import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { guestPdfService } from "../../../src/services/billing/guestPdfService";
import {
	type StripeBillingClient,
	StripeCheckoutService,
} from "../../../src/services/billing/stripeCheckoutService";
import { NotFoundError, ValidationError } from "../../../src/services/errors";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";
import { SALES_CONSENT } from "../../utils/sales-consent";

type Create = ReturnType<typeof vi.fn>;

function mockStripe(url: string | null = "https://checkout.stripe.test/x"): StripeBillingClient {
	return {
		customers: { create: vi.fn(async () => ({ id: "cus_new" })) },
		checkout: {
			sessions: {
				create: vi.fn(async () => ({ id: "cs_new", url })),
				retrieve: vi.fn(),
			},
		},
		coupons: { create: vi.fn(async () => ({ id: "coupon_test" })) },
		webhooks: { constructEvent: vi.fn() },
	};
}

async function createPack(over: { freeDownloads?: number; downloadCredits?: number } = {}) {
	return prismaTest.creditPack.create({
		data: {
			name: "Pack",
			priceCents: 499,
			downloadCredits: over.downloadCredits ?? 3,
			freeDownloads: over.freeDownloads ?? 1,
			isActive: true,
			stripePriceId: "price_pack",
		},
	});
}

async function createPremium(unlockGifts: unknown = { downloadCredits: 2, freeDownloads: 1 }) {
	const base = await createTestTemplate("Premium");
	return prismaTest.cVTemplate.update({
		where: { id: base.id },
		data: {
			isPremium: true,
			isActive: true,
			priceCents: 290,
			stripePriceId: "price_tpl",
			unlockGifts: unlockGifts as never,
		},
	});
}

/** Enveloppe la transaction réelle pour altérer ce que voit le callback. */
function patchTransaction(patch: (tx: never) => unknown) {
	const original = prismaTest.$transaction.bind(prismaTest) as unknown as (
		cb: (tx: never) => unknown,
	) => unknown;
	return vi
		.spyOn(prismaTest, "$transaction")
		.mockImplementation(((cb: (tx: never) => unknown) =>
			original((tx) => cb(patch(tx) as never))) as never);
}

/** Délégué `order` dont certaines méthodes sont remplacées, le reste reste réel. */
function withOrder(override: Record<string, unknown>) {
	return (tx: never) =>
		new Proxy(tx as object, {
			get(target, key) {
				const value = Reflect.get(target, key);
				if (key !== "order") return typeof value === "function" ? value.bind(target) : value;
				return new Proxy(value as object, {
					get(order, method) {
						if (typeof method === "string" && method in override) return override[method];
						const fn = Reflect.get(order, method);
						return typeof fn === "function" ? fn.bind(order) : fn;
					},
				});
			},
		});
}

const noUpdate = { updateMany: async () => ({ count: 0 }) };

describe("stripeCheckoutService — cas limites", () => {
	let stripe: StripeBillingClient;
	let service: StripeCheckoutService;

	beforeEach(() => {
		vi.stubEnv("STRIPE_CV_SLOT_PRICE_ID", "price_slot");
		stripe = mockStripe();
		service = new StripeCheckoutService(() => stripe);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllEnvs();
	});

	describe("ouverture du Checkout", () => {
		it("pack : utilisateur inconnu", async () => {
			const pack = await createPack();

			await expect(
				service.createCreditPackCheckout("inconnu", pack.id, SALES_CONSENT),
			).rejects.toBeInstanceOf(NotFoundError);
			expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
		});

		it("pack : pack inexistant", async () => {
			const user = await createTestUser();

			await expect(
				service.createCreditPackCheckout(user.id, "nope", SALES_CONSENT),
			).rejects.toThrow("Ce pack n'est pas disponible à l'achat");
		});

		it("template : utilisateur inconnu", async () => {
			const tpl = await createPremium();

			await expect(
				service.createTemplateUnlockCheckout("inconnu", tpl.id, SALES_CONSENT),
			).rejects.toBeInstanceOf(NotFoundError);
		});

		it("emplacement : utilisateur inconnu", async () => {
			await expect(service.createCvSlotCheckout("inconnu", SALES_CONSENT)).rejects.toBeInstanceOf(
				NotFoundError,
			);
		});

		it("template : cadeaux absents → commande sans cadeau", async () => {
			const user = await createTestUser();
			const tpl = await createPremium(null);

			await service.createTemplateUnlockCheckout(user.id, tpl.id, SALES_CONSENT);

			const order = await prismaTest.order.findFirst({ where: { userId: user.id } });
			expect(order).toMatchObject({ downloadCredits: 0, freeDownloads: 0 });
		});

		describe("Stripe ne renvoie pas d'URL", () => {
			beforeEach(() => {
				stripe = mockStripe(null);
				service = new StripeCheckoutService(() => stripe);
			});

			it("pack : erreur et aucune commande", async () => {
				const user = await createTestUser();
				const pack = await createPack();

				await expect(
					service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT),
				).rejects.toThrow("Impossible d'ouvrir le paiement");
				expect(await prismaTest.order.count()).toBe(0);
			});

			it("template : erreur et aucune commande", async () => {
				const user = await createTestUser();
				const tpl = await createPremium();

				await expect(
					service.createTemplateUnlockCheckout(user.id, tpl.id, SALES_CONSENT),
				).rejects.toThrow("Impossible d'ouvrir le paiement");
				expect(await prismaTest.order.count()).toBe(0);
			});

			it("emplacement : erreur et aucune commande", async () => {
				const user = await createTestUser();

				await expect(service.createCvSlotCheckout(user.id, SALES_CONSENT)).rejects.toThrow(
					"Impossible d'ouvrir le paiement",
				);
				expect(await prismaTest.order.count()).toBe(0);
			});
		});

		it("n'ouvre pas de Checkout si la session n'a pas d'identifiant", async () => {
			(stripe.checkout.sessions.create as Create).mockResolvedValueOnce({
				id: "",
				url: "https://x.test",
			});
			const user = await createTestUser();
			const pack = await createPack();

			await expect(
				service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT),
			).rejects.toBeInstanceOf(ValidationError);
		});
	});

	describe("validation des entrées de fulfill", () => {
		it.each(["", "   "])("pack : session vide (%j)", async (stripeSessionId) => {
			await expect(
				service.fulfillPaidPackSession({
					stripeSessionId,
					userId: "u",
					creditPackId: "p",
					paidPriceId: "price_pack",
				}),
			).rejects.toThrow("Session Stripe manquante");
		});

		it.each(["", "   "])("template : session vide (%j)", async (stripeSessionId) => {
			await expect(
				service.fulfillPaidTemplateSession({
					stripeSessionId,
					userId: "u",
					templateId: "t",
					paidPriceId: "price_tpl",
				}),
			).rejects.toThrow("Session Stripe manquante");
		});

		it.each(["", "   "])("emplacement : session vide (%j)", async (stripeSessionId) => {
			await expect(
				service.fulfillPaidCvSlotSession({
					stripeSessionId,
					userId: "u",
					paidPriceId: "price_slot",
				}),
			).rejects.toThrow("Session Stripe manquante");
		});

		it("pack : pack inexistant", async () => {
			const user = await createTestUser();

			await expect(
				service.fulfillPaidPackSession({
					stripeSessionId: "cs_1",
					userId: user.id,
					creditPackId: "nope",
					paidPriceId: "price_pack",
				}),
			).rejects.toBeInstanceOf(NotFoundError);
		});

		it("template : modèle inexistant", async () => {
			const user = await createTestUser();

			await expect(
				service.fulfillPaidTemplateSession({
					stripeSessionId: "cs_1",
					userId: user.id,
					templateId: "nope",
					paidPriceId: "price_tpl",
				}),
			).rejects.toBeInstanceOf(NotFoundError);
		});

		it("template : utilisateur inconnu", async () => {
			const tpl = await createPremium();

			await expect(
				service.fulfillPaidTemplateSession({
					stripeSessionId: "cs_1",
					userId: "inconnu",
					templateId: tpl.id,
					paidPriceId: "price_tpl",
				}),
			).rejects.toBeInstanceOf(NotFoundError);
		});

		it("emplacement : utilisateur inconnu", async () => {
			await expect(
				service.fulfillPaidCvSlotSession({
					stripeSessionId: "cs_1",
					userId: "inconnu",
					paidPriceId: "price_slot",
				}),
			).rejects.toBeInstanceOf(NotFoundError);
		});

		it("pack : la commande en attente concerne un autre pack", async () => {
			const user = await createTestUser();
			const pack = await createPack();
			const other = await createPack();
			await prismaTest.order.create({
				data: {
					userId: user.id,
					status: "PENDING",
					kind: "CREDIT_PACK",
					creditPackId: other.id,
					productLabel: "Autre",
					amountCents: 100,
					stripeSessionId: "cs_mix",
					stripePriceId: "price_pack",
				},
			});

			await expect(
				service.fulfillPaidPackSession({
					stripeSessionId: "cs_mix",
					userId: user.id,
					creditPackId: pack.id,
					paidPriceId: "price_pack",
				}),
			).rejects.toThrow("Le pack payé ne correspond pas à la commande");
			expect((await prismaTest.user.findUnique({ where: { id: user.id } }))?.downloadCredits).toBe(
				0,
			);
		});

		it("template : la commande en attente concerne un autre modèle", async () => {
			const user = await createTestUser();
			const tpl = await createPremium();
			const other = await createTestTemplate("Autre");
			await prismaTest.order.create({
				data: {
					userId: user.id,
					status: "PENDING",
					kind: "TEMPLATE_UNLOCK",
					templateId: other.id,
					productLabel: "Autre",
					amountCents: 100,
					stripeSessionId: "cs_mix",
					stripePriceId: "price_tpl",
				},
			});

			await expect(
				service.fulfillPaidTemplateSession({
					stripeSessionId: "cs_mix",
					userId: user.id,
					templateId: tpl.id,
					paidPriceId: "price_tpl",
				}),
			).rejects.toThrow("Le modèle payé ne correspond pas à la commande");
			expect(await prismaTest.unlockedTemplate.count()).toBe(0);
		});
	});

	describe("normalisation des montants et identifiants", () => {
		it("pack : montant négatif → prix du pack ; identifiants blancs ignorés ; devise par défaut", async () => {
			const user = await createTestUser();
			const pack = await createPack();

			await service.fulfillPaidPackSession({
				stripeSessionId: "cs_n",
				userId: user.id,
				creditPackId: pack.id,
				paidPriceId: "price_pack",
				amountCents: -5,
				customerId: "   ",
				paymentIntentId: "  ",
				currency: " ",
			});

			const order = await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_n" } });
			expect(order).toMatchObject({
				amountCents: 499,
				currency: "eur",
				stripePaymentIntentId: null,
			});
			expect((await prismaTest.user.findUnique({ where: { id: user.id } }))?.customerId).toBeNull();
		});

		it("pack : montant zéro conservé, devise et PaymentIntent nettoyés", async () => {
			const user = await createTestUser();
			const pack = await createPack();

			await service.fulfillPaidPackSession({
				stripeSessionId: "cs_z",
				userId: user.id,
				creditPackId: pack.id,
				paidPriceId: "price_pack",
				amountCents: 0,
				paymentIntentId: " pi_z ",
				currency: " usd ",
			});

			expect(
				await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_z" } }),
			).toMatchObject({ amountCents: 0, currency: "usd", stripePaymentIntentId: "pi_z" });
		});

		it("pack sans bonus gratuit : solde gratuit inchangé ; client déjà connu non écrasé", async () => {
			const user = await createTestUser();
			await prismaTest.user.update({ where: { id: user.id }, data: { customerId: "cus_old" } });
			const pack = await createPack({ freeDownloads: 0 });

			await service.fulfillPaidPackSession({
				stripeSessionId: "cs_f",
				userId: user.id,
				creditPackId: pack.id,
				paidPriceId: "price_pack",
				customerId: "cus_other",
			});

			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				downloadCredits: 3,
				freeDownloadsRemaining: 0,
				customerId: "cus_old",
			});
		});

		it("emplacement : montant négatif → prix de l'offre ; client déjà connu non écrasé", async () => {
			const user = await createTestUser();
			await prismaTest.user.update({ where: { id: user.id }, data: { customerId: "cus_old" } });

			await service.fulfillPaidCvSlotSession({
				stripeSessionId: "cs_s",
				userId: user.id,
				paidPriceId: "price_slot",
				amountCents: -1,
				customerId: "cus_other",
				paymentIntentId: "pi_s",
			});

			expect(
				await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_s" } }),
			).toMatchObject({ amountCents: 300, stripePaymentIntentId: "pi_s" });
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				extraStorageSlots: 1,
				customerId: "cus_old",
			});
		});

		it("emplacement : commande en attente passée payée, client renseigné", async () => {
			const user = await createTestUser();
			await prismaTest.order.create({
				data: {
					userId: user.id,
					status: "EXPIRED",
					kind: "CV_SLOT",
					productLabel: "Emplacement CV",
					amountCents: 300,
					stripeSessionId: "cs_p",
					stripePriceId: "price_slot",
				},
			});

			const res = await service.fulfillPaidCvSlotSession({
				stripeSessionId: "cs_p",
				userId: user.id,
				paidPriceId: "price_slot",
				customerId: "cus_new",
			});

			expect(res.alreadyFulfilled).toBe(false);
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				extraStorageSlots: 1,
				customerId: "cus_new",
			});
		});

		it("template sans prix ni cadeau : commande à 0, seul le client est enregistré", async () => {
			const user = await createTestUser();
			const tpl = await createPremium(null);
			await prismaTest.cVTemplate.update({ where: { id: tpl.id }, data: { priceCents: null } });

			await service.fulfillPaidTemplateSession({
				stripeSessionId: "cs_t",
				userId: user.id,
				templateId: tpl.id,
				paidPriceId: "price_tpl",
				customerId: "cus_tpl",
				paymentIntentId: "pi_t",
				amountCents: null,
			});

			expect(
				await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_t" } }),
			).toMatchObject({
				amountCents: 0,
				downloadCredits: 0,
				freeDownloads: 0,
				stripePaymentIntentId: "pi_t",
			});
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				downloadCredits: 0,
				freeDownloadsRemaining: 0,
				customerId: "cus_tpl",
			});
			expect(await prismaTest.downloadGrant.count()).toBe(0);
			expect(await prismaTest.unlockedTemplate.count()).toBe(1);
		});

		it("template : cadeau en crédits payants seulement", async () => {
			const user = await createTestUser();
			const tpl = await createPremium({ downloadCredits: 4, freeDownloads: 0 });

			await service.fulfillPaidTemplateSession({
				stripeSessionId: "cs_c",
				userId: user.id,
				templateId: tpl.id,
				paidPriceId: "price_tpl",
			});

			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				downloadCredits: 4,
				freeDownloadsRemaining: 0,
			});
			expect(await prismaTest.downloadGrant.count()).toBe(0);
		});
	});

	describe("concurrence", () => {
		const sessionInput = (userId: string) => ({
			stripeSessionId: "cs_race",
			userId,
		});

		describe("violation d'unicité (P2002) à l'écriture", () => {
			const calls = [
				[
					"pack",
					async (s: StripeCheckoutService, userId: string) => {
						const pack = await createPack();
						return s.fulfillPaidPackSession({
							...sessionInput(userId),
							creditPackId: pack.id,
							paidPriceId: "price_pack",
						});
					},
				],
				[
					"template",
					async (s: StripeCheckoutService, userId: string) => {
						const tpl = await createPremium();
						return s.fulfillPaidTemplateSession({
							...sessionInput(userId),
							templateId: tpl.id,
							paidPriceId: "price_tpl",
						});
					},
				],
				[
					"emplacement",
					async (s: StripeCheckoutService, userId: string) =>
						s.fulfillPaidCvSlotSession({
							...sessionInput(userId),
							paidPriceId: "price_slot",
						}),
				],
			] as const;

			it.each(calls)(
				"%s : commande déjà payée par l'autre appel → alreadyFulfilled",
				async (_n, run) => {
					const user = await createTestUser();
					await prismaTest.order.create({
						data: {
							userId: user.id,
							status: "PAID",
							kind: "CREDIT_PACK",
							productLabel: "X",
							amountCents: 1,
							stripeSessionId: "cs_race",
							stripePriceId: "p",
						},
					});
					vi.spyOn(prismaTest, "$transaction").mockRejectedValueOnce({ code: "P2002" });

					await expect(run(service, user.id)).resolves.toEqual({ alreadyFulfilled: true });
				},
			);

			it.each(calls)("%s : commande non payée → l'erreur remonte", async (_n, run) => {
				const user = await createTestUser();
				const err = { code: "P2002" };
				vi.spyOn(prismaTest, "$transaction").mockRejectedValueOnce(err);

				await expect(run(service, user.id)).rejects.toBe(err);
			});

			it.each(calls)("%s : autre erreur de base → remontée telle quelle", async (_n, run) => {
				const user = await createTestUser();
				const err = new Error("connexion perdue");
				vi.spyOn(prismaTest, "$transaction").mockRejectedValueOnce(err);

				await expect(run(service, user.id)).rejects.toBe(err);
			});

			it.each(calls)("%s : valeur rejetée non objet → remontée", async (_n, run) => {
				const user = await createTestUser();
				vi.spyOn(prismaTest, "$transaction").mockRejectedValueOnce("boom");

				await expect(run(service, user.id)).rejects.toBe("boom");
			});
		});

		describe("commande déjà passée payée entre la lecture et la mise à jour", () => {
			const pending = async (userId: string, extra: Record<string, unknown>) =>
				prismaTest.order.create({
					data: {
						userId,
						status: "PENDING",
						productLabel: "X",
						amountCents: 1,
						stripeSessionId: "cs_race",
						stripePriceId: "p",
						...extra,
					} as never,
				});

			it("pack : rien n'est crédité", async () => {
				const user = await createTestUser();
				const pack = await createPack();
				await pending(user.id, { kind: "CREDIT_PACK", creditPackId: pack.id });
				patchTransaction(withOrder(noUpdate));

				const res = await service.fulfillPaidPackSession({
					...sessionInput(user.id),
					creditPackId: pack.id,
					paidPriceId: "price_pack",
				});

				expect(res.alreadyFulfilled).toBe(true);
				expect(
					(await prismaTest.user.findUnique({ where: { id: user.id } }))?.downloadCredits,
				).toBe(0);
			});

			it("template : rien n'est débloqué", async () => {
				const user = await createTestUser();
				const tpl = await createPremium();
				await pending(user.id, { kind: "TEMPLATE_UNLOCK", templateId: tpl.id });
				patchTransaction(withOrder(noUpdate));

				const res = await service.fulfillPaidTemplateSession({
					...sessionInput(user.id),
					templateId: tpl.id,
					paidPriceId: "price_tpl",
				});

				expect(res.alreadyFulfilled).toBe(true);
				expect(await prismaTest.unlockedTemplate.count()).toBe(0);
			});

			it("emplacement : aucun emplacement ajouté", async () => {
				const user = await createTestUser();
				await pending(user.id, { kind: "CV_SLOT" });
				patchTransaction(withOrder(noUpdate));

				const res = await service.fulfillPaidCvSlotSession({
					...sessionInput(user.id),
					paidPriceId: "price_slot",
				});

				expect(res.alreadyFulfilled).toBe(true);
				expect(
					(await prismaTest.user.findUnique({ where: { id: user.id } }))?.extraStorageSlots,
				).toBe(0);
			});
		});
	});

	describe("expireUnpaidSession", () => {
		it.each(["", "   "])("session vide (%j) : sans effet", async (id) => {
			const spy = vi.spyOn(prismaTest.order, "updateMany");

			await service.expireUnpaidSession(id);

			expect(spy).not.toHaveBeenCalled();
		});
	});

	describe("applyChargeRefund", () => {
		async function paidOrder(over: Record<string, unknown> = {}) {
			const user = await createTestUser();
			await prismaTest.user.update({
				where: { id: user.id },
				data: { downloadCredits: 5, freeDownloadsRemaining: 2 },
			});
			const order = await prismaTest.order.create({
				data: {
					userId: user.id,
					status: "PAID",
					kind: "CREDIT_PACK",
					productLabel: "Pack",
					amountCents: 500,
					stripeSessionId: "cs_r",
					stripePaymentIntentId: "pi_r",
					stripePriceId: "p",
					downloadCredits: 5,
					freeDownloads: 2,
					...over,
				} as never,
			});
			return { user, order };
		}

		const refund = (amount: number, fully = false) =>
			service.applyChargeRefund({
				paymentIntentId: "pi_r",
				amountRefundedCents: amount,
				fullyRefunded: fully,
			});

		it.each(["", "   "])("PaymentIntent vide (%j) → erreur", async (paymentIntentId) => {
			await expect(
				service.applyChargeRefund({ paymentIntentId, amountRefundedCents: 1, fullyRefunded: true }),
			).rejects.toThrow("PaymentIntent manquant");
		});

		it("commande inconnue → NotFound", async () => {
			await expect(refund(100)).rejects.toBeInstanceOf(NotFoundError);
		});

		it("montant remboursé égal au montant payé : traité comme intégral sans l'indicateur", async () => {
			const { user } = await paidOrder();

			await refund(500, false);

			expect(
				await prismaTest.order.findUnique({ where: { stripePaymentIntentId: "pi_r" } }),
			).toMatchObject({ status: "REFUNDED", creditsReclaimed: 5, freeReclaimed: 2 });
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				downloadCredits: 0,
				freeDownloadsRemaining: 0,
			});
		});

		it("commande à 0 € : un remboursement partiel reste partiel", async () => {
			await paidOrder({ amountCents: 0 });

			await refund(10, false);

			expect(
				(await prismaTest.order.findUnique({ where: { stripePaymentIntentId: "pi_r" } }))?.status,
			).toBe("PARTIALLY_REFUNDED");
		});

		it("remboursement partiel répété : la date du premier est conservée", async () => {
			await paidOrder();
			await refund(100);
			const first = await prismaTest.order.findUnique({ where: { stripePaymentIntentId: "pi_r" } });

			await refund(200);

			const second = await prismaTest.order.findUnique({
				where: { stripePaymentIntentId: "pi_r" },
			});
			expect(second?.refundedAmountCents).toBe(200);
			expect(second?.refundedAt?.getTime()).toBe(first?.refundedAt?.getTime());
		});

		it("remboursement partiel sur une commande déjà remboursée : inchangée", async () => {
			await paidOrder({ status: "REFUNDED", refundedAmountCents: 500 });

			await refund(100);

			expect(
				await prismaTest.order.findUnique({ where: { stripePaymentIntentId: "pi_r" } }),
			).toMatchObject({ status: "REFUNDED", refundedAmountCents: 500 });
		});

		it("commande sans utilisateur : marquée remboursée, aucun solde touché", async () => {
			const { user } = await paidOrder({ userId: null });

			await refund(500, true);

			expect(
				await prismaTest.order.findUnique({ where: { stripePaymentIntentId: "pi_r" } }),
			).toMatchObject({ status: "REFUNDED", creditsReclaimed: 0, freeReclaimed: 0 });
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				downloadCredits: 5,
				freeDownloadsRemaining: 2,
			});
		});

		it("rien à reprendre (soldes déjà à zéro) : aucune mise à jour du compte", async () => {
			const { user } = await paidOrder();
			await prismaTest.user.update({
				where: { id: user.id },
				data: { downloadCredits: 0, freeDownloadsRemaining: 0 },
			});

			await refund(500, true);

			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				downloadCredits: 0,
				freeDownloadsRemaining: 0,
			});
		});

		it("commande déjà supprimée pendant la transaction : sans erreur ni effet", async () => {
			const { user } = await paidOrder();
			patchTransaction(withOrder({ findUnique: async () => null }));

			await expect(refund(500, true)).resolves.toEqual({ applied: true });

			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				downloadCredits: 5,
			});
			expect(
				(await prismaTest.order.findUnique({ where: { stripePaymentIntentId: "pi_r" } }))?.status,
			).toBe("PAID");
		});

		it("remboursement concurrent déjà appliqué : les crédits ne sont pas repris deux fois", async () => {
			const { user } = await paidOrder();
			patchTransaction(withOrder(noUpdate));

			await refund(500, true);

			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toMatchObject({
				downloadCredits: 5,
				freeDownloadsRemaining: 2,
			});
		});

		it("impression invité remboursée : révoque le lien", async () => {
			const revoke = vi.spyOn(guestPdfService, "revokeOnRefund").mockResolvedValue(undefined);
			const { order } = await paidOrder({ kind: "GUEST_PDF", userId: null });

			await refund(500, true);

			expect(revoke).toHaveBeenCalledWith(order.id);
		});
	});

	describe("handleWebhook — formes de session Stripe", () => {
		const savedSecret = process.env.STRIPE_WEBHOOK_SECRET;
		let constructEvent: Create;
		let retrieve: Create;

		const send = () => service.handleWebhook(Buffer.from("{}"), "sig");

		beforeEach(() => {
			process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
			constructEvent = stripe.webhooks.constructEvent as Create;
			retrieve = stripe.checkout.sessions.retrieve as Create;
		});

		afterEach(() => {
			if (savedSecret === undefined) delete process.env.STRIPE_WEBHOOK_SECRET;
			else process.env.STRIPE_WEBHOOK_SECRET = savedSecret;
		});

		const completed = (metadata: Record<string, string>) =>
			constructEvent.mockReturnValueOnce({
				type: "checkout.session.completed",
				data: { object: { id: "cs_w", payment_status: "paid", metadata } },
			});

		it("client, PaymentIntent et prix fournis sous forme d'objets", async () => {
			const user = await createTestUser();
			const pack = await createPack();
			completed({ userId: user.id, creditPackId: pack.id });
			retrieve.mockResolvedValueOnce({
				line_items: { data: [{ price: { id: "price_pack" } }] },
				customer: { id: "cus_obj" },
				payment_intent: { id: "pi_obj" },
				amount_total: 450,
				currency: "eur",
			});

			expect(await send()).toEqual({ ignored: false, alreadyFulfilled: false });

			expect(
				await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_w" } }),
			).toMatchObject({ amountCents: 450, stripePaymentIntentId: "pi_obj" });
			expect((await prismaTest.user.findUnique({ where: { id: user.id } }))?.customerId).toBe(
				"cus_obj",
			);
		});

		it("client, PaymentIntent et prix fournis sous forme de chaînes", async () => {
			const user = await createTestUser();
			const pack = await createPack();
			completed({ userId: user.id, creditPackId: pack.id });
			retrieve.mockResolvedValueOnce({
				line_items: { data: [{ price: "price_pack" }] },
				customer: "cus_str",
				payment_intent: "pi_str",
				amount_total: null,
				currency: "eur",
			});

			await send();

			expect(
				await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_w" } }),
			).toMatchObject({ amountCents: 499, stripePaymentIntentId: "pi_str" });
			expect((await prismaTest.user.findUnique({ where: { id: user.id } }))?.customerId).toBe(
				"cus_str",
			);
		});

		it("session sans client ni PaymentIntent : commande créée sans eux", async () => {
			const user = await createTestUser();
			const pack = await createPack();
			completed({ userId: user.id, creditPackId: pack.id });
			retrieve.mockResolvedValueOnce({
				line_items: { data: [{ price: { id: "price_pack" } }] },
				customer: null,
				payment_intent: null,
				amount_total: 499,
				currency: "eur",
			});

			await send();

			expect(
				await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_w" } }),
			).toMatchObject({ stripePaymentIntentId: null });
			expect((await prismaTest.user.findUnique({ where: { id: user.id } }))?.customerId).toBeNull();
		});

		it("charge.refunded avec PaymentIntent sous forme d'objet", async () => {
			const user = await createTestUser();
			await prismaTest.order.create({
				data: {
					userId: user.id,
					status: "PAID",
					kind: "CREDIT_PACK",
					productLabel: "Pack",
					amountCents: 500,
					stripeSessionId: "cs_o",
					stripePaymentIntentId: "pi_obj",
					stripePriceId: "p",
				},
			});
			constructEvent.mockReturnValueOnce({
				type: "charge.refunded",
				data: {
					object: { payment_intent: { id: "pi_obj" }, amount_refunded: 100, refunded: false },
				},
			});

			expect(await send()).toEqual({ ignored: false });

			expect(
				(await prismaTest.order.findUnique({ where: { stripePaymentIntentId: "pi_obj" } }))?.status,
			).toBe("PARTIALLY_REFUNDED");
		});

		it("charge.refunded sans montant remboursé : traité comme 0 (partiel)", async () => {
			const user = await createTestUser();
			await prismaTest.order.create({
				data: {
					userId: user.id,
					status: "PAID",
					kind: "CREDIT_PACK",
					productLabel: "Pack",
					amountCents: 500,
					stripeSessionId: "cs_o",
					stripePaymentIntentId: "pi_z",
					stripePriceId: "p",
				},
			});
			constructEvent.mockReturnValueOnce({
				type: "charge.refunded",
				data: { object: { payment_intent: "pi_z", refunded: false } },
			});

			await send();

			expect(
				await prismaTest.order.findUnique({ where: { stripePaymentIntentId: "pi_z" } }),
			).toMatchObject({ status: "PARTIALLY_REFUNDED", refundedAmountCents: 0 });
		});

		describe("impression invité", () => {
			const guest = () =>
				constructEvent.mockReturnValueOnce({
					type: "checkout.session.completed",
					data: {
						object: { id: "cs_g", payment_status: "paid", metadata: { guestToken: " tok " } },
					},
				});

			it("transmet jeton, prix et montant à l'impression invité", async () => {
				const spy = vi
					.spyOn(guestPdfService, "fulfillPaidSession")
					.mockResolvedValue({ alreadyFulfilled: false });
				guest();
				retrieve.mockResolvedValueOnce({
					line_items: { data: [{ price: { id: "price_guest" } }] },
					payment_intent: { id: "pi_g" },
					amount_total: 199,
					currency: "eur",
					customer_details: { email: "a@b.test" },
				});

				expect(await send()).toEqual({ ignored: false, alreadyFulfilled: false });

				expect(spy).toHaveBeenCalledWith({
					stripeSessionId: "cs_g",
					guestToken: "tok",
					paidPriceId: "price_guest",
					amountCents: 199,
					paymentIntentId: "pi_g",
					currency: "eur",
					email: "a@b.test",
				});
			});

			it("sans montant ni e-mail : valeurs nulles transmises", async () => {
				const spy = vi
					.spyOn(guestPdfService, "fulfillPaidSession")
					.mockResolvedValue({ alreadyFulfilled: true });
				guest();
				retrieve.mockResolvedValueOnce({
					line_items: { data: [{ price: "price_guest" }] },
					payment_intent: null,
					amount_total: null,
					currency: "eur",
					customer_details: null,
				});

				expect(await send()).toEqual({ ignored: false, alreadyFulfilled: true });

				expect(spy).toHaveBeenCalledWith(
					expect.objectContaining({ amountCents: null, paymentIntentId: null, email: null }),
				);
			});
		});
	});
});
