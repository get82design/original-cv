import { beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import {
	type StripeBillingClient,
	StripeCheckoutService,
} from "../../../src/services/billing/stripeCheckoutService";
import { ConflictError, NotFoundError, ValidationError } from "../../../src/services/errors";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";
import { SALES_CONSENT } from "../../utils/sales-consent";

function mockStripe(): StripeBillingClient {
	let sessionCount = 0;
	return {
		customers: {
			create: vi.fn(async () => ({ id: "cus_test" })),
		},
		checkout: {
			sessions: {
				create: vi.fn(async () => {
					sessionCount += 1;
					return {
						id: `cs_test_${sessionCount}`,
						url: "https://checkout.stripe.test/cs_test",
					};
				}),
				retrieve: vi.fn(),
			},
		},
		coupons: { create: vi.fn(async () => ({ id: "coupon_test" })) },
		webhooks: {
			constructEvent: vi.fn(),
		},
	};
}

async function createPack(input: {
	name: string;
	stripePriceId?: string | null;
	isActive?: boolean;
	downloadCredits?: number;
	freeDownloads?: number;
}) {
	return prismaTest.creditPack.create({
		data: {
			name: input.name,
			priceCents: 499,
			downloadCredits: input.downloadCredits ?? 3,
			freeDownloads: input.freeDownloads ?? 1,
			isActive: input.isActive ?? true,
			stripePriceId: input.stripePriceId === undefined ? "price_test" : input.stripePriceId,
		},
	});
}

describe("stripeCheckoutService", () => {
	let stripe: StripeBillingClient;
	let service: StripeCheckoutService;

	beforeEach(() => {
		stripe = mockStripe();
		service = new StripeCheckoutService(() => stripe);
	});

	it("createCreditPackCheckout refuse un pack inactif", async () => {
		const user = await createTestUser();
		const pack = await createPack({ name: "Inactif", isActive: false });

		await expect(
			service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT),
		).rejects.toMatchObject({
			message: "Ce pack n'est pas disponible à l'achat",
		});
		await expect(
			service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT),
		).rejects.toBeInstanceOf(ValidationError);
	});

	it("createCreditPackCheckout refuse un pack sans stripePriceId", async () => {
		const user = await createTestUser();
		const pack = await createPack({ name: "Sans prix", stripePriceId: null });

		await expect(
			service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT),
		).rejects.toMatchObject({
			message: "Ce pack n'est pas encore en vente",
		});
	});

	it("createCreditPackCheckout crée le client Stripe puis le réutilise", async () => {
		const user = await createTestUser();
		const pack = await createPack({ name: "Pack", stripePriceId: "price_abc" });

		const first = await service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT);
		expect(first.url).toBe("https://checkout.stripe.test/cs_test");
		expect(stripe.customers.create).toHaveBeenCalledTimes(1);

		const stored = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(stored?.customerId).toBe("cus_test");

		await service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT);
		expect(stripe.customers.create).toHaveBeenCalledTimes(1);

		const createSession = stripe.checkout.sessions.create as ReturnType<typeof vi.fn>;
		expect(createSession).toHaveBeenCalledTimes(2);
		expect(createSession.mock.calls[0]?.[0]).toMatchObject({
			mode: "payment",
			customer: "cus_test",
			line_items: [{ price: "price_abc", quantity: 1 }],
			metadata: { userId: user.id, creditPackId: pack.id },
		});
		expect(createSession.mock.calls[0]?.[0].success_url).toContain("/profile?checkout=success");

		const orders = await prismaTest.order.findMany({
			where: { userId: user.id },
			orderBy: { stripeSessionId: "asc" },
		});
		expect(orders).toHaveLength(2);
		expect(orders[0]).toMatchObject({
			status: "PENDING",
			productLabel: "Pack",
			amountCents: 499,
			stripeSessionId: "cs_test_1",
			stripePriceId: "price_abc",
			downloadCredits: 3,
			freeDownloads: 1,
		});
		const still = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(still?.downloadCredits).toBe(0);
	});

	it("listPurchasablePacks ne renvoie que les packs actifs liés", async () => {
		await createPack({ name: "En vente", stripePriceId: "price_ok" });
		await createPack({ name: "Inactif", stripePriceId: "price_off", isActive: false });
		await createPack({ name: "Sans lien", stripePriceId: null });

		const listed = await service.listPurchasablePacks();
		expect(listed.map((p) => p.name)).toEqual(["En vente"]);
	});

	it("fulfillPaidPackSession crédite les deux soldes", async () => {
		const user = await createTestUser();
		const pack = await createPack({
			name: "Pack",
			stripePriceId: "price_ok",
			downloadCredits: 3,
			freeDownloads: 2,
		});

		const result = await service.fulfillPaidPackSession({
			stripeSessionId: "cs_once",
			userId: user.id,
			creditPackId: pack.id,
			paidPriceId: "price_ok",
			customerId: "cus_from_session",
		});

		expect(result.alreadyFulfilled).toBe(false);
		const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(updated?.downloadCredits).toBe(3);
		expect(updated?.freeDownloadsRemaining).toBe(2);
		expect(updated?.customerId).toBe("cus_from_session");

		const order = await prismaTest.order.findUnique({
			where: { stripeSessionId: "cs_once" },
		});
		expect(order).toMatchObject({
			status: "PAID",
			userId: user.id,
			creditPackId: pack.id,
			productLabel: "Pack",
			amountCents: 499,
			downloadCredits: 3,
			freeDownloads: 2,
			stripePriceId: "price_ok",
		});
		expect(order?.paidAt).toBeTruthy();
	});

	it("fulfillPaidPackSession ne crédite pas deux fois la même session", async () => {
		const user = await createTestUser();
		const pack = await createPack({
			name: "Pack",
			stripePriceId: "price_ok",
			downloadCredits: 3,
			freeDownloads: 1,
		});
		const input = {
			stripeSessionId: "cs_dup",
			userId: user.id,
			creditPackId: pack.id,
			paidPriceId: "price_ok",
		};

		await service.fulfillPaidPackSession(input);
		const second = await service.fulfillPaidPackSession(input);
		expect(second.alreadyFulfilled).toBe(true);

		const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(updated?.downloadCredits).toBe(3);
		expect(updated?.freeDownloadsRemaining).toBe(1);
		expect(await prismaTest.order.count()).toBe(1);
	});

	it("fulfillPaidPackSession refuse un prix différent du pack", async () => {
		const user = await createTestUser();
		const pack = await createPack({ name: "Pack", stripePriceId: "price_ok" });

		await expect(
			service.fulfillPaidPackSession({
				stripeSessionId: "cs_bad",
				userId: user.id,
				creditPackId: pack.id,
				paidPriceId: "price_other",
			}),
		).rejects.toBeInstanceOf(ValidationError);

		const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(updated?.downloadCredits).toBe(0);
		expect(await prismaTest.order.count()).toBe(0);
	});

	it("fulfillPaidPackSession refuse un utilisateur inconnu", async () => {
		const pack = await createPack({ name: "Pack", stripePriceId: "price_ok" });
		await expect(
			service.fulfillPaidPackSession({
				stripeSessionId: "cs_ghost",
				userId: "user-missing",
				creditPackId: pack.id,
				paidPriceId: "price_ok",
			}),
		).rejects.toBeInstanceOf(NotFoundError);
	});

	it("fulfillPaidPackSession passe une commande PENDING en PAID sans la dupliquer", async () => {
		const user = await createTestUser();
		const pack = await createPack({
			name: "Pack",
			stripePriceId: "price_ok",
			downloadCredits: 3,
			freeDownloads: 1,
		});
		await service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT);

		const result = await service.fulfillPaidPackSession({
			stripeSessionId: "cs_test_1",
			userId: user.id,
			creditPackId: pack.id,
			paidPriceId: "price_ok",
			amountCents: 599,
			paymentIntentId: "pi_1",
			currency: "eur",
		});

		expect(result.alreadyFulfilled).toBe(false);
		expect(await prismaTest.order.count()).toBe(1);
		const order = await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_test_1" } });
		expect(order).toMatchObject({
			status: "PAID",
			amountCents: 599,
			stripePaymentIntentId: "pi_1",
			currency: "eur",
		});
		const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(updated?.downloadCredits).toBe(3);
	});

	it("expireUnpaidSession n'accorde aucun crédit", async () => {
		const user = await createTestUser();
		const pack = await createPack({ name: "Pack", stripePriceId: "price_ok" });
		await service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT);

		await service.expireUnpaidSession("cs_test_1");
		await service.expireUnpaidSession("cs_test_1");

		const order = await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_test_1" } });
		expect(order?.status).toBe("EXPIRED");
		const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(updated?.downloadCredits).toBe(0);
		expect(pack.id).toBeTruthy();
	});

	it("expireUnpaidSession ignore une commande déjà payée", async () => {
		const user = await createTestUser();
		const pack = await createPack({
			name: "Pack",
			stripePriceId: "price_ok",
			downloadCredits: 3,
			freeDownloads: 0,
		});
		await service.fulfillPaidPackSession({
			stripeSessionId: "cs_paid",
			userId: user.id,
			creditPackId: pack.id,
			paidPriceId: "price_ok",
			paymentIntentId: "pi_paid",
		});

		await service.expireUnpaidSession("cs_paid");

		const order = await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_paid" } });
		expect(order?.status).toBe("PAID");
		const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(updated?.downloadCredits).toBe(3);
	});

	it("applyChargeRefund intégral reprend le solde restant une seule fois", async () => {
		const user = await createTestUser();
		const pack = await createPack({
			name: "Pack",
			stripePriceId: "price_ok",
			downloadCredits: 5,
			freeDownloads: 2,
		});
		await service.fulfillPaidPackSession({
			stripeSessionId: "cs_ref",
			userId: user.id,
			creditPackId: pack.id,
			paidPriceId: "price_ok",
			amountCents: 499,
			paymentIntentId: "pi_ref",
		});
		await prismaTest.user.update({
			where: { id: user.id },
			data: { downloadCredits: 2, freeDownloadsRemaining: 0 },
		});

		await service.applyChargeRefund({
			paymentIntentId: "pi_ref",
			amountRefundedCents: 499,
			fullyRefunded: true,
		});
		await service.applyChargeRefund({
			paymentIntentId: "pi_ref",
			amountRefundedCents: 499,
			fullyRefunded: true,
		});

		const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(updated?.downloadCredits).toBe(0);
		expect(updated?.freeDownloadsRemaining).toBe(0);
		const order = await prismaTest.order.findUnique({ where: { stripePaymentIntentId: "pi_ref" } });
		expect(order).toMatchObject({
			status: "REFUNDED",
			refundedAmountCents: 499,
			creditsReclaimed: 2,
			freeReclaimed: 0,
		});
	});

	it("applyChargeRefund partiel ne touche pas aux crédits", async () => {
		const user = await createTestUser();
		const pack = await createPack({
			name: "Pack",
			stripePriceId: "price_ok",
			downloadCredits: 5,
			freeDownloads: 1,
		});
		await service.fulfillPaidPackSession({
			stripeSessionId: "cs_part",
			userId: user.id,
			creditPackId: pack.id,
			paidPriceId: "price_ok",
			amountCents: 499,
			paymentIntentId: "pi_part",
		});

		await service.applyChargeRefund({
			paymentIntentId: "pi_part",
			amountRefundedCents: 100,
			fullyRefunded: false,
		});

		const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(updated?.downloadCredits).toBe(5);
		expect(updated?.freeDownloadsRemaining).toBe(1);
		const order = await prismaTest.order.findUnique({
			where: { stripePaymentIntentId: "pi_part" },
		});
		expect(order).toMatchObject({
			status: "PARTIALLY_REFUNDED",
			refundedAmountCents: 100,
			creditsReclaimed: 0,
			freeReclaimed: 0,
		});

		await prismaTest.user.update({
			where: { id: user.id },
			data: { downloadCredits: 1, freeDownloadsRemaining: 1 },
		});
		await service.applyChargeRefund({
			paymentIntentId: "pi_part",
			amountRefundedCents: 499,
			fullyRefunded: true,
		});
		const afterFull = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(afterFull?.downloadCredits).toBe(0);
		expect(afterFull?.freeDownloadsRemaining).toBe(0);
		const refunded = await prismaTest.order.findUnique({
			where: { stripePaymentIntentId: "pi_part" },
		});
		expect(refunded).toMatchObject({
			status: "REFUNDED",
			creditsReclaimed: 1,
			freeReclaimed: 1,
		});
	});

	it("handleWebhook crédite et fige le montant, expire, rembourse, ignore le reste", async () => {
		process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
		const user = await createTestUser();
		const pack = await createPack({
			name: "Pack webhook",
			stripePriceId: "price_ok",
			downloadCredits: 3,
			freeDownloads: 1,
		});
		await service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT);

		const constructEvent = stripe.webhooks.constructEvent as ReturnType<typeof vi.fn>;
		const retrieve = stripe.checkout.sessions.retrieve as ReturnType<typeof vi.fn>;
		retrieve.mockResolvedValue({
			id: "cs_test_1",
			amount_total: 599,
			currency: "eur",
			payment_intent: "pi_wh",
			customer: "cus_wh",
			line_items: { data: [{ price: { id: "price_ok" } }] },
		});
		constructEvent.mockReturnValueOnce({
			type: "checkout.session.completed",
			data: {
				object: {
					id: "cs_test_1",
					payment_status: "paid",
					metadata: { userId: user.id, creditPackId: pack.id },
				},
			},
		});

		const paid = await service.handleWebhook(Buffer.from("{}"), "sig");
		expect(paid).toEqual({ ignored: false, alreadyFulfilled: false });
		const paidOrder = await prismaTest.order.findUnique({
			where: { stripeSessionId: "cs_test_1" },
		});
		expect(paidOrder).toMatchObject({
			status: "PAID",
			amountCents: 599,
			stripePaymentIntentId: "pi_wh",
		});

		constructEvent.mockReturnValueOnce({
			type: "checkout.session.expired",
			data: { object: { id: "cs_test_1" } },
		});
		await service.handleWebhook(Buffer.from("{}"), "sig");
		const stillPaid = await prismaTest.order.findUnique({
			where: { stripeSessionId: "cs_test_1" },
		});
		expect(stillPaid?.status).toBe("PAID");

		constructEvent.mockReturnValueOnce({
			type: "charge.refunded",
			data: {
				object: {
					payment_intent: "pi_wh",
					amount_refunded: 599,
					refunded: true,
				},
			},
		});
		const refunded = await service.handleWebhook(Buffer.from("{}"), "sig");
		expect(refunded).toEqual({ ignored: false });
		const refundedOrder = await prismaTest.order.findUnique({
			where: { stripePaymentIntentId: "pi_wh" },
		});
		expect(refundedOrder?.status).toBe("REFUNDED");

		constructEvent.mockReturnValueOnce({
			type: "payment_intent.created",
			data: { object: {} },
		});
		const ignored = await service.handleWebhook(Buffer.from("{}"), "sig");
		expect(ignored).toEqual({ ignored: true });
	});

	describe("unlock template premium", () => {
		async function createPremiumTemplate(
			input: {
				stripePriceId?: string | null;
				isPremium?: boolean;
				isActive?: boolean;
				priceCents?: number | null;
			} = {},
		) {
			const base = await createTestTemplate("Premium");
			return prismaTest.cVTemplate.update({
				where: { id: base.id },
				data: {
					isPremium: input.isPremium ?? true,
					isActive: input.isActive ?? true,
					priceCents: input.priceCents === undefined ? 290 : input.priceCents,
					stripePriceId: input.stripePriceId === undefined ? "price_tpl" : input.stripePriceId,
					unlockGifts: { downloadCredits: 2, freeDownloads: 1 },
				},
			});
		}

		it("createTemplateUnlockCheckout ouvre le Checkout et enregistre une commande PENDING", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();

			const { url } = await service.createTemplateUnlockCheckout(
				user.id,
				template.id,
				SALES_CONSENT,
			);
			expect(url).toBe("https://checkout.stripe.test/cs_test");

			const createSession = stripe.checkout.sessions.create as ReturnType<typeof vi.fn>;
			expect(createSession.mock.calls[0]?.[0]).toMatchObject({
				mode: "payment",
				line_items: [{ price: "price_tpl", quantity: 1 }],
				metadata: { userId: user.id, templateId: template.id },
			});
			expect(createSession.mock.calls[0]?.[0].success_url).toContain(
				`/modeles/${template.slug}?checkout=success`,
			);

			const order = await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_test_1" } });
			expect(order).toMatchObject({
				status: "PENDING",
				kind: "TEMPLATE_UNLOCK",
				templateId: template.id,
				productLabel: template.name,
				amountCents: 290,
				stripePriceId: "price_tpl",
				downloadCredits: 2,
				freeDownloads: 1,
			});
			expect(await prismaTest.unlockedTemplate.count()).toBe(0);
		});

		it("createTemplateUnlockCheckout renvoie vers returnPath, et refuse un chemin externe", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();

			await service.createTemplateUnlockCheckout(user.id, template.id, SALES_CONSENT, "/cv/abc123");
			const createSession = stripe.checkout.sessions.create as ReturnType<typeof vi.fn>;
			const params = createSession.mock.calls[0]?.[0];
			expect(params.success_url).toMatch(/\/cv\/abc123\?checkout=success$/);
			expect(params.cancel_url).toMatch(/\/cv\/abc123\?checkout=cancel$/);

			for (const bad of ["//evil.com", "https://evil.com", "/ok?x=1", "cv/abc"]) {
				await expect(
					service.createTemplateUnlockCheckout(user.id, template.id, SALES_CONSENT, bad),
				).rejects.toBeInstanceOf(ValidationError);
			}
			expect(createSession).toHaveBeenCalledTimes(1);
		});

		it("createTemplateUnlockCheckout refuse un modèle non premium, inactif ou non tarifé", async () => {
			const user = await createTestUser();
			const free = await createPremiumTemplate({ isPremium: false });
			const inactive = await createPremiumTemplate({ isActive: false });
			const noPrice = await createPremiumTemplate({ stripePriceId: null });
			const noCents = await createPremiumTemplate({ priceCents: null });

			for (const t of [free, inactive]) {
				await expect(
					service.createTemplateUnlockCheckout(user.id, t.id, SALES_CONSENT),
				).rejects.toMatchObject({
					message: "Ce modèle n'est pas disponible à l'achat",
				});
			}
			for (const t of [noPrice, noCents]) {
				await expect(
					service.createTemplateUnlockCheckout(user.id, t.id, SALES_CONSENT),
				).rejects.toMatchObject({
					message: "Ce modèle n'est pas encore en vente",
				});
			}
			expect(await prismaTest.order.count()).toBe(0);
		});

		it("createTemplateUnlockCheckout refuse un modèle déjà débloqué", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();
			await prismaTest.unlockedTemplate.create({
				data: { userId: user.id, templateId: template.id, method: "GIFT" },
			});

			await expect(
				service.createTemplateUnlockCheckout(user.id, template.id, SALES_CONSENT),
			).rejects.toBeInstanceOf(ConflictError);
			expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
		});

		it("fulfillPaidTemplateSession débloque, offre les cadeaux et passe la commande PAID", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();
			await service.createTemplateUnlockCheckout(user.id, template.id, SALES_CONSENT);

			const result = await service.fulfillPaidTemplateSession({
				stripeSessionId: "cs_test_1",
				userId: user.id,
				templateId: template.id,
				paidPriceId: "price_tpl",
				amountCents: 290,
				paymentIntentId: "pi_tpl",
			});

			expect(result.alreadyFulfilled).toBe(false);
			const unlock = await prismaTest.unlockedTemplate.findUnique({
				where: { userId_templateId: { userId: user.id, templateId: template.id } },
			});
			expect(unlock?.method).toBe("STRIPE");
			const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
			expect(updated?.downloadCredits).toBe(2);
			expect(updated?.freeDownloadsRemaining).toBe(1);
			expect(await prismaTest.downloadGrant.count({ where: { userId: user.id } })).toBe(1);
			expect(await prismaTest.order.count()).toBe(1);
			const order = await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_test_1" } });
			expect(order).toMatchObject({ status: "PAID", stripePaymentIntentId: "pi_tpl" });
		});

		it("fulfillPaidTemplateSession ne débloque ni ne crédite deux fois la même session", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();
			const input = {
				stripeSessionId: "cs_dup_tpl",
				userId: user.id,
				templateId: template.id,
				paidPriceId: "price_tpl",
			};

			await service.fulfillPaidTemplateSession(input);
			const second = await service.fulfillPaidTemplateSession(input);

			expect(second.alreadyFulfilled).toBe(true);
			expect(await prismaTest.unlockedTemplate.count()).toBe(1);
			const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
			expect(updated?.downloadCredits).toBe(2);
			expect(updated?.freeDownloadsRemaining).toBe(1);
			expect(await prismaTest.order.count()).toBe(1);
		});

		it("fulfillPaidTemplateSession refuse un prix différent du modèle", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();

			await expect(
				service.fulfillPaidTemplateSession({
					stripeSessionId: "cs_bad_tpl",
					userId: user.id,
					templateId: template.id,
					paidPriceId: "price_other",
				}),
			).rejects.toBeInstanceOf(ValidationError);
			expect(await prismaTest.unlockedTemplate.count()).toBe(0);
			expect(await prismaTest.order.count()).toBe(0);
		});

		it("fulfillPaidTemplateSession sur un modèle déjà débloqué paie sans redonner de cadeaux", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();
			await prismaTest.unlockedTemplate.create({
				data: { userId: user.id, templateId: template.id, method: "GIFT" },
			});

			const result = await service.fulfillPaidTemplateSession({
				stripeSessionId: "cs_twice",
				userId: user.id,
				templateId: template.id,
				paidPriceId: "price_tpl",
			});

			expect(result.alreadyFulfilled).toBe(false);
			expect(await prismaTest.unlockedTemplate.count()).toBe(1);
			const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
			expect(updated?.downloadCredits).toBe(0);
			expect(updated?.freeDownloadsRemaining).toBe(0);
			const order = await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_twice" } });
			expect(order).toMatchObject({ status: "PAID", downloadCredits: 0, freeDownloads: 0 });
		});

		it("applyChargeRefund intégral révoque l'unlock payé et reprend les cadeaux", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();
			await service.fulfillPaidTemplateSession({
				stripeSessionId: "cs_ref_tpl",
				userId: user.id,
				templateId: template.id,
				paidPriceId: "price_tpl",
				amountCents: 290,
				paymentIntentId: "pi_ref_tpl",
			});

			await service.applyChargeRefund({
				paymentIntentId: "pi_ref_tpl",
				amountRefundedCents: 290,
				fullyRefunded: true,
			});

			expect(await prismaTest.unlockedTemplate.count()).toBe(0);
			const updated = await prismaTest.user.findUnique({ where: { id: user.id } });
			expect(updated?.downloadCredits).toBe(0);
			expect(updated?.freeDownloadsRemaining).toBe(0);
			const order = await prismaTest.order.findUnique({
				where: { stripePaymentIntentId: "pi_ref_tpl" },
			});
			expect(order?.status).toBe("REFUNDED");
		});

		it("applyChargeRefund partiel garde l'unlock", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();
			await service.fulfillPaidTemplateSession({
				stripeSessionId: "cs_part_tpl",
				userId: user.id,
				templateId: template.id,
				paidPriceId: "price_tpl",
				amountCents: 290,
				paymentIntentId: "pi_part_tpl",
			});

			await service.applyChargeRefund({
				paymentIntentId: "pi_part_tpl",
				amountRefundedCents: 100,
				fullyRefunded: false,
			});

			expect(await prismaTest.unlockedTemplate.count()).toBe(1);
		});

		it("applyChargeRefund intégral ne retire pas un unlock cadeau préexistant", async () => {
			const user = await createTestUser();
			const template = await createPremiumTemplate();
			await prismaTest.unlockedTemplate.create({
				data: { userId: user.id, templateId: template.id, method: "GIFT" },
			});
			await service.fulfillPaidTemplateSession({
				stripeSessionId: "cs_gift_tpl",
				userId: user.id,
				templateId: template.id,
				paidPriceId: "price_tpl",
				amountCents: 290,
				paymentIntentId: "pi_gift_tpl",
			});

			await service.applyChargeRefund({
				paymentIntentId: "pi_gift_tpl",
				amountRefundedCents: 290,
				fullyRefunded: true,
			});

			expect(await prismaTest.unlockedTemplate.count()).toBe(1);
		});

		it("handleWebhook route un paiement template vers l'unlock", async () => {
			process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
			const user = await createTestUser();
			const template = await createPremiumTemplate();
			await service.createTemplateUnlockCheckout(user.id, template.id, SALES_CONSENT);

			(stripe.checkout.sessions.retrieve as ReturnType<typeof vi.fn>).mockResolvedValue({
				id: "cs_test_1",
				amount_total: 290,
				currency: "eur",
				payment_intent: "pi_tpl_wh",
				customer: "cus_wh",
				line_items: { data: [{ price: { id: "price_tpl" } }] },
			});
			(stripe.webhooks.constructEvent as ReturnType<typeof vi.fn>).mockReturnValueOnce({
				type: "checkout.session.completed",
				data: {
					object: {
						id: "cs_test_1",
						payment_status: "paid",
						metadata: { userId: user.id, templateId: template.id },
					},
				},
			});

			const res = await service.handleWebhook(Buffer.from("{}"), "sig");
			expect(res).toEqual({ ignored: false, alreadyFulfilled: false });
			expect(
				await prismaTest.unlockedTemplate.findUnique({
					where: { userId_templateId: { userId: user.id, templateId: template.id } },
				}),
			).toMatchObject({ method: "STRIPE" });
		});
	});
});

describe("stripeCheckoutService — plafond de solde (50)", () => {
	let stripe: StripeBillingClient;
	let service: StripeCheckoutService;

	beforeEach(() => {
		stripe = mockStripe();
		service = new StripeCheckoutService(() => stripe);
	});

	it("createCreditPackCheckout refuse avant Checkout un pack qui ferait dépasser le plafond", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 48 } });
		const pack = await createPack({ name: "Pack 5", downloadCredits: 5, freeDownloads: 0 });

		await expect(
			service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT),
		).rejects.toBeInstanceOf(ValidationError);
		await expect(service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT)).rejects.toThrow(
			/Plafond de 50 Originals atteint/,
		);
		expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
		expect(await prismaTest.order.count()).toBe(0);
	});

	it("createCreditPackCheckout refuse aussi sur le solde gratuit (bonus du pack)", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({ where: { id: user.id }, data: { freeDownloadsRemaining: 50 } });
		const pack = await createPack({ name: "Pack bonus", downloadCredits: 3, freeDownloads: 1 });

		await expect(service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT)).rejects.toThrow(
			/avec logo atteint/,
		);
		expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
	});

	it("createCreditPackCheckout accepte un pack qui tient exactement au plafond", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 47 } });
		const pack = await createPack({ name: "Pack 3", downloadCredits: 3, freeDownloads: 0 });

		await expect(
			service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT),
		).resolves.toMatchObject({
			url: "https://checkout.stripe.test/cs_test",
		});
	});

	it("fulfillPaidPackSession ne tronque jamais un pack déjà payé", async () => {
		const user = await createTestUser();
		const pack = await createPack({ name: "Pack payé", downloadCredits: 5, freeDownloads: 0 });
		await service.createCreditPackCheckout(user.id, pack.id, SALES_CONSENT);
		// Solde monté entre l'ouverture du Checkout et le webhook.
		await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 48 } });

		await service.fulfillPaidPackSession({
			stripeSessionId: "cs_test_1",
			userId: user.id,
			creditPackId: pack.id,
			paidPriceId: "price_test",
		});

		const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(after.downloadCredits).toBe(53);
	});

	it("fulfillPaidTemplateSession tronque les cadeaux au plafond et fige le montant accordé sur la commande", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({
			where: { id: user.id },
			data: { downloadCredits: 49, freeDownloadsRemaining: 50 },
		});
		const base = await createTestTemplate("Premium");
		const template = await prismaTest.cVTemplate.update({
			where: { id: base.id },
			data: {
				isPremium: true,
				priceCents: 290,
				stripePriceId: "price_tpl",
				unlockGifts: { downloadCredits: 2, freeDownloads: 1 },
			},
		});
		await service.createTemplateUnlockCheckout(user.id, template.id, SALES_CONSENT);

		await service.fulfillPaidTemplateSession({
			stripeSessionId: "cs_test_1",
			userId: user.id,
			templateId: template.id,
			paidPriceId: "price_tpl",
			amountCents: 290,
			paymentIntentId: "pi_tpl",
		});

		const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(after.downloadCredits).toBe(50);
		expect(after.freeDownloadsRemaining).toBe(50);
		expect(await prismaTest.unlockedTemplate.count({ where: { userId: user.id } })).toBe(1);
		const order = await prismaTest.order.findUniqueOrThrow({
			where: { stripeSessionId: "cs_test_1" },
		});
		expect(order).toMatchObject({ status: "PAID", downloadCredits: 1, freeDownloads: 0 });
		expect(await prismaTest.downloadGrant.count({ where: { userId: user.id } })).toBe(0);
	});
});
