import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PDF_FAILED_MESSAGE } from "@/services/pdf/recordPdfFailure";
import { prismaTest } from "../../../lib/prismaTest";
import { seedTemplates } from "../../../prisma/seedDatas/cv-template";
import { GuestPdfService } from "../../../src/services/billing/guestPdfService";
import type { StripeBillingClient } from "../../../src/services/billing/stripeCheckoutService";
import { appSettingService } from "../../../src/services/commons/appSettingService";
import {
	GUEST_PDF_SETTING_KEYS,
	GUEST_SNAPSHOT_MAX_BYTES,
} from "../../../src/services/commons/guestPdf";
import { RateLimiter } from "../../../src/services/commons/rateLimit";
import { NotFoundError, ValidationError } from "../../../src/services/errors";
import * as mailService from "../../../src/services/mail/mailService";
import type { PdfProvider } from "../../../src/services/pdf/pdfProvider";
import { createTestTemplate } from "../../utils/create-test-template";
import { SALES_CONSENT } from "../../utils/sales-consent";

const put = vi.fn(async ({ key }: { key: string }) => ({ publicUrl: `/uploads/${key}` }));
const storage = {
	put,
	deleteIfManaged: vi.fn(async (_url: string | null | undefined) => {}),
	deleteByPrefix: vi.fn(async () => {}),
};

function mockStripe(
	url: string | null = "https://checkout.stripe.test/guest",
): StripeBillingClient {
	let count = 0;
	return {
		customers: { create: vi.fn() },
		checkout: {
			sessions: {
				create: vi.fn(async () => {
					count += 1;
					return { id: `cs_cases_${count}`, url };
				}),
				retrieve: vi.fn(),
			},
		},
		coupons: { create: vi.fn(async () => ({ id: "coupon_test" })) },
		webhooks: { constructEvent: vi.fn() },
	};
}

describe("guestPdfService — cas limites", () => {
	let generate: ReturnType<typeof vi.fn<PdfProvider["generate"]>>;
	let limiter: RateLimiter;
	let stripe: StripeBillingClient;
	let service: GuestPdfService;

	const build = () =>
		new GuestPdfService(
			() => stripe,
			() => ({ generate }),
			limiter,
			() => storage,
		);

	beforeEach(async () => {
		process.env.NEXTAUTH_SECRET = "test-secret";
		process.env.PDF_PRINT_BASE_URL = "http://localhost:3001";
		put.mockClear();
		generate = vi.fn<PdfProvider["generate"]>(async () => Buffer.from("%PDF-1.4 test"));
		limiter = new RateLimiter(100, 1000);
		stripe = mockStripe();
		service = build();
		await appSettingService.set(GUEST_PDF_SETTING_KEYS.stripePriceId, "price_guest_base");
		await appSettingService.set(GUEST_PDF_SETTING_KEYS.priceCents, "399");
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllEnvs();
	});

	async function openCheckout(cv: Record<string, unknown> = {}) {
		const template = await createTestTemplate();
		const { downloadToken } = await service.createCheckout(
			{ templateId: template.id, title: "Mon CV", photo: null, ...cv },
			"ip",
			SALES_CONSENT,
		);
		const purchase = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
			where: { downloadToken },
		});
		return { downloadToken, purchase, template };
	}

	const fulfill = (downloadToken: string, extra: Record<string, unknown> = {}) =>
		service.fulfillPaidSession({
			stripeSessionId: "cs_cases_1",
			guestToken: downloadToken,
			paidPriceId: "price_guest_base",
			amountCents: 399,
			paymentIntentId: "pi_1",
			email: "visiteur@example.com",
			...extra,
		});

	describe("createCheckout", () => {
		it("sans identifiant client : regroupé sous « unknown »", async () => {
			const check = vi.spyOn(limiter, "check");
			const template = await createTestTemplate();

			await service.createCheckout({ templateId: template.id, title: "CV" }, "", SALES_CONSENT);

			expect(check).toHaveBeenCalledWith("unknown");
		});

		it("refuse un CV dont le snapshot dépasse la taille autorisée", async () => {
			const template = await createTestTemplate();

			await expect(
				service.createCheckout(
					{ templateId: template.id, title: "x".repeat(GUEST_SNAPSHOT_MAX_BYTES + 1) },
					"ip",
					SALES_CONSENT,
				),
			).rejects.toThrow("Le CV est trop volumineux");
			expect(await prismaTest.order.count()).toBe(0);
		});

		it("Stripe sans URL : erreur et aucune commande", async () => {
			stripe = mockStripe(null);
			service = build();
			const template = await createTestTemplate();

			await expect(
				service.createCheckout({ templateId: template.id, title: "CV" }, "ip", SALES_CONSENT),
			).rejects.toThrow("Impossible d'ouvrir le paiement");
			expect(await prismaTest.order.count()).toBe(0);
		});
	});

	describe("couleur principale du snapshot", () => {
		const layoutWith = (name: unknown) => {
			const seed = seedTemplates[0]!;
			const defaultStyles = { ...(seed.defaultStyles as object), primaryColor: { name } };
			return { layout: (seed.structure as { layout: unknown }).layout, defaultStyles };
		};

		it("est conservée (nettoyée) pour les stats admin", async () => {
			const { purchase } = await openCheckout({ layoutGeneral: layoutWith("  blue  ") });

			expect(purchase.primaryColorName).toBe("blue");
		});

		it("nom blanc : aucun nom conservé", async () => {
			const { purchase } = await openCheckout({ layoutGeneral: layoutWith("   ") });

			expect(purchase.primaryColorName).toBeNull();
		});

		it("sans layout : aucun nom conservé", async () => {
			const { purchase } = await openCheckout();

			expect(purchase.primaryColorName).toBeNull();
		});
	});

	describe("fulfillPaidSession", () => {
		it.each(["", "   "])("session vide (%j)", async (stripeSessionId) => {
			await expect(
				service.fulfillPaidSession({
					stripeSessionId,
					guestToken: "t",
					paidPriceId: "price_guest_base",
				}),
			).rejects.toThrow("Session Stripe manquante");
		});

		it("session inconnue → NotFound", async () => {
			await expect(
				service.fulfillPaidSession({
					stripeSessionId: "cs_inconnue",
					guestToken: "t",
					paidPriceId: "price_guest_base",
				}),
			).rejects.toBeInstanceOf(NotFoundError);
		});

		it("montant négatif → montant de la commande ; e-mail et PaymentIntent nettoyés", async () => {
			const { downloadToken, purchase } = await openCheckout();

			const res = await fulfill(downloadToken, {
				amountCents: -1,
				paymentIntentId: " pi_x ",
				email: " a@b.test ",
				currency: " usd ",
			});

			expect(res).toEqual({ alreadyFulfilled: false });
			expect(await prismaTest.order.findUnique({ where: { id: purchase.orderId } })).toMatchObject({
				status: "PAID",
				amountCents: 399,
				currency: "usd",
				customerEmail: "a@b.test",
				stripePaymentIntentId: "pi_x",
			});
		});

		it("valeurs optionnelles blanches ou absentes : devise par défaut, pas d'e-mail ni de PaymentIntent", async () => {
			const { downloadToken, purchase } = await openCheckout();

			await fulfill(downloadToken, {
				amountCents: null,
				paymentIntentId: null,
				email: "  ",
				currency: undefined,
			});

			expect(await prismaTest.order.findUnique({ where: { id: purchase.orderId } })).toMatchObject({
				amountCents: 399,
				currency: "eur",
				customerEmail: null,
				stripePaymentIntentId: null,
			});
		});

		it("montant zéro conservé", async () => {
			const { downloadToken, purchase } = await openCheckout();

			await fulfill(downloadToken, { amountCents: 0 });

			expect(
				(await prismaTest.order.findUnique({ where: { id: purchase.orderId } }))?.amountCents,
			).toBe(0);
		});

		it("commande payée entre-temps par un autre appel : pas de seconde génération", async () => {
			const { downloadToken } = await openCheckout();
			vi.spyOn(prismaTest.order, "updateMany").mockResolvedValueOnce({ count: 0 });

			expect(await fulfill(downloadToken)).toEqual({ alreadyFulfilled: true });
		});
	});

	describe("hors environnement de test : génération lancée en arrière-plan", () => {
		beforeEach(() => {
			vi.stubEnv("VITEST", "false");
			vi.stubEnv("NODE_ENV", "production");
		});

		const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

		async function paidPurchase(status?: "FAILED" | "RUNNING") {
			const opened = await openCheckout();
			await prismaTest.order.update({
				where: { id: opened.purchase.orderId },
				data: { status: "PAID" },
			});
			if (status) {
				await prismaTest.guestPdfPurchase.update({
					where: { id: opened.purchase.id },
					data: { status, ...(status === "FAILED" ? { errorMessage: "KO" } : {}) },
				});
			}
			return opened;
		}

		it("le paiement lance processPurchase sans attendre", async () => {
			const { downloadToken, purchase } = await openCheckout();
			const spy = vi.spyOn(service, "processPurchase").mockResolvedValue(undefined);

			await fulfill(downloadToken);

			expect(spy).toHaveBeenCalledWith(purchase.id);
		});

		it("un échec de la génération en arrière-plan est journalisé, pas propagé", async () => {
			const { downloadToken } = await openCheckout();
			const error = vi.spyOn(console, "error").mockImplementation(() => {});
			vi.spyOn(service, "processPurchase").mockRejectedValue(new Error("boom"));

			await expect(fulfill(downloadToken)).resolves.toEqual({ alreadyFulfilled: false });
			await flush();

			expect(error).toHaveBeenCalledWith(
				"[guestPdfService.processPurchase]",
				expect.any(String),
				expect.any(Error),
			);
		});

		it("getStatus relance la génération d'un achat payé resté PENDING", async () => {
			const { downloadToken, purchase } = await paidPurchase();
			const spy = vi.spyOn(service, "processPurchase").mockResolvedValue(undefined);

			const status = await service.getStatus(downloadToken);

			expect(status.status).toBe("PENDING");
			expect(spy).toHaveBeenCalledWith(purchase.id);
		});

		it("getStatus : l'échec de la relance est journalisé", async () => {
			const { downloadToken, purchase } = await paidPurchase();
			const error = vi.spyOn(console, "error").mockImplementation(() => {});
			vi.spyOn(service, "processPurchase").mockRejectedValue(new Error("boom"));

			await service.getStatus(downloadToken);
			await flush();

			expect(error).toHaveBeenCalledWith(
				"[guestPdfService.processPurchase.requeue]",
				purchase.id,
				expect.any(Error),
			);
		});

		it("getStatus ne relance pas un achat déjà en cours", async () => {
			const { downloadToken } = await paidPurchase("RUNNING");
			const spy = vi.spyOn(service, "processPurchase").mockResolvedValue(undefined);

			await service.getStatus(downloadToken);

			expect(spy).not.toHaveBeenCalled();
		});

		it("retry relance la génération, et journalise un échec", async () => {
			const { downloadToken, purchase } = await paidPurchase("FAILED");
			const error = vi.spyOn(console, "error").mockImplementation(() => {});
			const spy = vi.spyOn(service, "processPurchase").mockRejectedValue(new Error("boom"));

			await service.retry(downloadToken);
			await flush();

			expect(spy).toHaveBeenCalledWith(purchase.id);
			expect(error).toHaveBeenCalledWith(
				"[guestPdfService.processPurchase.retry]",
				purchase.id,
				expect.any(Error),
			);
		});
	});

	describe("processPurchase", () => {
		async function paid() {
			const opened = await openCheckout();
			await fulfill(opened.downloadToken);
			return opened;
		}

		it("achat disparu après le claim : sans erreur", async () => {
			const { purchase } = await paid();
			vi.spyOn(prismaTest.guestPdfPurchase, "findUnique").mockResolvedValueOnce(null);

			await expect(service.processPurchase(purchase.id)).resolves.toBeUndefined();

			expect(generate).not.toHaveBeenCalled();
		});

		it("snapshot absent : FAILED avec un message explicite, rien généré", async () => {
			const { purchase } = await paid();
			await prismaTest.$executeRaw`UPDATE "GuestPdfPurchase" SET "snapshot" = NULL WHERE id = ${purchase.id}`;

			await service.processPurchase(purchase.id);

			const after = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchase.id },
			});
			expect(after.status).toBe("FAILED");
			expect(after.errorMessage).toBeTruthy();
			expect(generate).not.toHaveBeenCalled();
		});

		it("titre blanc : le PDF est généré sous le titre « CV »", async () => {
			const { purchase } = await paid();
			await prismaTest.guestPdfPurchase.update({
				where: { id: purchase.id },
				data: { snapshot: { title: "   " } },
			});

			await service.processPurchase(purchase.id);

			expect(generate).toHaveBeenCalledWith(expect.objectContaining({ title: "CV" }));
		});

		it("erreur non standard du générateur : message par défaut", async () => {
			const { purchase } = await paid();
			generate.mockRejectedValueOnce("boom");

			await service.processPurchase(purchase.id);

			expect(
				(await prismaTest.guestPdfPurchase.findUniqueOrThrow({ where: { id: purchase.id } }))
					.errorMessage,
			).toBe(PDF_FAILED_MESSAGE);
		});

		it("message technique long : jamais montré à l'invité", async () => {
			const { purchase } = await paid();
			generate.mockRejectedValueOnce(new Error("x".repeat(900)));

			await service.processPurchase(purchase.id);

			expect(
				(await prismaTest.guestPdfPurchase.findUniqueOrThrow({ where: { id: purchase.id } }))
					.errorMessage,
			).toBe(PDF_FAILED_MESSAGE);
		});

		it("e-mail non envoyé : l'achat reste prêt, l'erreur est journalisée", async () => {
			const { purchase } = await paid();
			const error = vi.spyOn(console, "error").mockImplementation(() => {});
			vi.spyOn(mailService, "sendGuestPdfEmail").mockRejectedValueOnce(new Error("SMTP KO"));

			await service.processPurchase(purchase.id);

			expect(
				(await prismaTest.guestPdfPurchase.findUniqueOrThrow({ where: { id: purchase.id } }))
					.status,
			).toBe("READY");
			expect(error).toHaveBeenCalledWith("[guestPdfService.email]", purchase.id, expect.any(Error));
		});

		it("achat déjà pris en charge : ne régénère pas", async () => {
			const { purchase } = await paid();
			await service.processPurchase(purchase.id);
			generate.mockClear();

			await service.processPurchase(purchase.id);

			expect(generate).not.toHaveBeenCalled();
		});
	});

	describe("jeton de téléchargement", () => {
		it.each(["", "   "])("jeton vide (%j) → NotFound", async (token) => {
			await expect(service.getStatus(token)).rejects.toBeInstanceOf(NotFoundError);
			await expect(service.retry(token)).rejects.toBeInstanceOf(NotFoundError);
		});

		it("jeton entouré d'espaces : retrouvé", async () => {
			const { downloadToken } = await openCheckout();

			expect(await service.getStatus(`  ${downloadToken}  `)).toMatchObject({
				status: "AWAITING_PAYMENT",
			});
		});
	});

	it("les erreurs métier du service sont des ValidationError", async () => {
		await expect(service.createCheckout({}, "ip", SALES_CONSENT)).rejects.toBeInstanceOf(
			ValidationError,
		);
	});
});
