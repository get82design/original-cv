import { beforeEach, describe, expect, it, vi } from "vitest";
import { PDF_FAILED_MESSAGE } from "@/services/pdf/recordPdfFailure";
import { prismaTest } from "../../../lib/prismaTest";
import { GuestPdfService } from "../../../src/services/billing/guestPdfService";
import {
	type StripeBillingClient,
	StripeCheckoutService,
} from "../../../src/services/billing/stripeCheckoutService";
import { appSettingService } from "../../../src/services/commons/appSettingService";
import { GUEST_PDF_SETTING_KEYS } from "../../../src/services/commons/guestPdf";
import { RateLimiter } from "../../../src/services/commons/rateLimit";
import { NotFoundError, ValidationError } from "../../../src/services/errors";
import type { PdfProvider } from "../../../src/services/pdf/pdfProvider";
import { createTestTemplate } from "../../utils/create-test-template";
import { SALES_CONSENT } from "../../utils/sales-consent";

const put = vi.fn(async ({ key }: { key: string }) => ({ publicUrl: `/uploads/${key}` }));
const deleteIfManaged = vi.fn(async (_url: string | null | undefined) => {});
const storage = { put, deleteIfManaged, deleteByPrefix: vi.fn(async () => {}) };

function mockStripe(): StripeBillingClient {
	let count = 0;
	return {
		customers: { create: vi.fn() },
		checkout: {
			sessions: {
				create: vi.fn(async () => {
					count += 1;
					return { id: `cs_guest_${count}`, url: "https://checkout.stripe.test/guest" };
				}),
				retrieve: vi.fn(),
			},
		},
		coupons: { create: vi.fn(async () => ({ id: "coupon_test" })) },
		webhooks: { constructEvent: vi.fn() },
	};
}

const okProvider: PdfProvider = { generate: vi.fn(async () => Buffer.from("%PDF-1.4 test")) };

async function setBaseOffer() {
	await appSettingService.set(GUEST_PDF_SETTING_KEYS.stripePriceId, "price_guest_base");
	await appSettingService.set(GUEST_PDF_SETTING_KEYS.priceCents, "399");
}

function cvFor(templateId: string, extra: Record<string, unknown> = {}) {
	return { templateId, title: "Mon CV", photo: null, ...extra };
}

describe("guestPdfService", () => {
	let stripe: StripeBillingClient;
	let service: GuestPdfService;

	beforeEach(() => {
		process.env.NEXTAUTH_SECRET = "test-secret";
		process.env.PDF_PRINT_BASE_URL = "http://localhost:3001";
		put.mockClear();
		deleteIfManaged.mockClear();
		(okProvider.generate as ReturnType<typeof vi.fn>).mockClear();
		stripe = mockStripe();
		service = new GuestPdfService(
			() => stripe,
			() => okProvider,
			new RateLimiter(100, 1000),
			() => storage,
		);
	});

	describe("createCheckout", () => {
		it("refuse tant que le Price de base n'est pas configuré", async () => {
			const template = await createTestTemplate();
			await expect(
				service.createCheckout(cvFor(template.id), "ip", SALES_CONSENT),
			).rejects.toBeInstanceOf(ValidationError);
		});

		it("template gratuit : Price de base, commande sans compte et snapshot figé", async () => {
			await setBaseOffer();
			const template = await createTestTemplate();

			const { url, downloadToken } = await service.createCheckout(
				cvFor(template.id),
				"ip",
				SALES_CONSENT,
			);
			expect(url).toBe("https://checkout.stripe.test/guest");

			const createSession = stripe.checkout.sessions.create as ReturnType<typeof vi.fn>;
			expect(createSession.mock.calls[0]?.[0]).toMatchObject({
				mode: "payment",
				line_items: [{ price: "price_guest_base", quantity: 1 }],
				metadata: { guestToken: downloadToken },
			});
			expect(createSession.mock.calls[0]?.[0].success_url).toContain(
				`/telecharger/${downloadToken}`,
			);

			const order = await prismaTest.order.findUnique({
				where: { stripeSessionId: "cs_guest_1" },
				include: { guestPurchase: true },
			});
			expect(order).toMatchObject({
				userId: null,
				status: "PENDING",
				kind: "GUEST_PDF",
				amountCents: 399,
				downloadCredits: 0,
				freeDownloads: 0,
			});
			expect(order?.guestPurchase?.snapshot).toMatchObject({ title: "Mon CV" });
			expect(order?.guestPurchase?.downloadToken).toBe(downloadToken);
		});

		it("template premium : prix et Price du catalogue", async () => {
			const template = await createTestTemplate("Premium");
			await prismaTest.cVTemplate.update({
				where: { id: template.id },
				data: { isPremium: true, priceCents: 700, stripePriceId: "price_premium" },
			});

			await service.createCheckout(cvFor(template.id), "ip", SALES_CONSENT);

			const createSession = stripe.checkout.sessions.create as ReturnType<typeof vi.fn>;
			expect(createSession.mock.calls[0]?.[0].line_items).toEqual([
				{ price: "price_premium", quantity: 1 },
			]);
			const order = await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_guest_1" } });
			expect(order?.amountCents).toBe(700);
		});

		it("template premium sans prix : pas en vente", async () => {
			await setBaseOffer();
			const template = await createTestTemplate("Premium");
			await prismaTest.cVTemplate.update({ where: { id: template.id }, data: { isPremium: true } });

			await expect(
				service.createCheckout(cvFor(template.id), "ip", SALES_CONSENT),
			).rejects.toBeInstanceOf(ValidationError);
		});

		it("refuse un CV invalide, un template inactif et une photo trop lourde", async () => {
			await setBaseOffer();
			const template = await createTestTemplate();

			await expect(
				service.createCheckout({ title: "" }, "ip", SALES_CONSENT),
			).rejects.toMatchObject({
				message: "Le CV envoyé est invalide",
			});

			await prismaTest.cVTemplate.update({ where: { id: template.id }, data: { isActive: false } });
			await expect(
				service.createCheckout(cvFor(template.id), "ip", SALES_CONSENT),
			).rejects.toBeInstanceOf(ValidationError);

			await prismaTest.cVTemplate.update({ where: { id: template.id }, data: { isActive: true } });
			await expect(
				service.createCheckout(
					cvFor(template.id, { photo: "x".repeat(400_001) }),
					"ip",
					SALES_CONSENT,
				),
			).rejects.toMatchObject({ message: "La photo est trop volumineuse" });
			expect(await prismaTest.order.count()).toBe(0);
		});

		it("limite le nombre de checkouts par client", async () => {
			await setBaseOffer();
			const template = await createTestTemplate();
			const limited = new GuestPdfService(
				() => stripe,
				() => okProvider,
				new RateLimiter(1, 1000),
			);

			await limited.createCheckout(cvFor(template.id), "1.2.3.4", SALES_CONSENT);
			await expect(
				limited.createCheckout(cvFor(template.id), "1.2.3.4", SALES_CONSENT),
			).rejects.toMatchObject({
				code: "TOO_MANY_REQUESTS",
			});
			await expect(
				limited.createCheckout(cvFor(template.id), "5.6.7.8", SALES_CONSENT),
			).resolves.toBeTruthy();
		});
	});

	describe("paiement, génération, statut", () => {
		async function openCheckout() {
			await setBaseOffer();
			const template = await createTestTemplate();
			const { downloadToken } = await service.createCheckout(
				cvFor(template.id),
				"ip",
				SALES_CONSENT,
			);
			const purchase = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { downloadToken },
			});
			return { downloadToken, purchaseId: purchase.id, template };
		}

		const paid = (downloadToken: string, extra: Record<string, unknown> = {}) => ({
			stripeSessionId: "cs_guest_1",
			guestToken: downloadToken,
			paidPriceId: "price_guest_base",
			amountCents: 399,
			paymentIntentId: "pi_guest_1",
			email: "visiteur@example.com",
			...extra,
		});

		it("ne génère rien avant paiement et ne livre pas le snapshot", async () => {
			const { downloadToken, purchaseId } = await openCheckout();

			expect(await service.getStatus(downloadToken)).toMatchObject({ status: "AWAITING_PAYMENT" });
			await service.processPurchase(purchaseId);
			expect(okProvider.generate).not.toHaveBeenCalled();
			await expect(service.getPrintSnapshot(purchaseId)).rejects.toBeInstanceOf(NotFoundError);
		});

		it("paiement : commande payée, PDF généré, snapshot purgé, idempotent", async () => {
			const { downloadToken, purchaseId } = await openCheckout();

			expect(await service.fulfillPaidSession(paid(downloadToken))).toEqual({
				alreadyFulfilled: false,
			});
			expect(await service.fulfillPaidSession(paid(downloadToken))).toEqual({
				alreadyFulfilled: true,
			});

			const order = await prismaTest.order.findUniqueOrThrow({
				where: { stripeSessionId: "cs_guest_1" },
			});
			expect(order).toMatchObject({
				status: "PAID",
				customerEmail: "visiteur@example.com",
				stripePaymentIntentId: "pi_guest_1",
			});
			expect(order.paidAt).not.toBeNull();

			expect(await service.getPrintSnapshot(purchaseId)).toMatchObject({ title: "Mon CV" });

			await service.processPurchase(purchaseId);
			expect(okProvider.generate).toHaveBeenCalledTimes(1);
			const renderUrl = (okProvider.generate as ReturnType<typeof vi.fn>).mock.calls[0]?.[0]
				.renderUrl as string;
			expect(renderUrl).toContain(`/render/cv/${purchaseId}?token=`);
			expect(put.mock.calls[0]?.[0].key).toBe(`guest/${downloadToken}.pdf`);

			const stored = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchaseId },
			});
			expect(stored.status).toBe("READY");
			expect(stored.snapshot).toBeNull();
			expect(await service.getStatus(downloadToken)).toMatchObject({
				status: "READY",
				pdfUrl: `/uploads/guest/${downloadToken}.pdf`,
			});

			// Une seule génération même si le job est rappelé
			await service.processPurchase(purchaseId);
			expect(okProvider.generate).toHaveBeenCalledTimes(1);
		});

		it("refuse un prix ou un jeton qui ne correspondent pas à la commande", async () => {
			const { downloadToken } = await openCheckout();

			await expect(
				service.fulfillPaidSession(paid(downloadToken, { paidPriceId: "price_autre" })),
			).rejects.toBeInstanceOf(ValidationError);
			await expect(service.fulfillPaidSession(paid("jeton-incorrect"))).rejects.toBeInstanceOf(
				ValidationError,
			);
			await expect(
				service.fulfillPaidSession(paid(downloadToken, { stripeSessionId: "cs_inconnue" })),
			).rejects.toBeInstanceOf(NotFoundError);

			const order = await prismaTest.order.findUniqueOrThrow({
				where: { stripeSessionId: "cs_guest_1" },
			});
			expect(order.status).toBe("PENDING");
		});

		it("échec de génération : FAILED puis retry possible, snapshot conservé", async () => {
			const { downloadToken, purchaseId } = await openCheckout();
			await service.fulfillPaidSession(paid(downloadToken));

			const failing = new GuestPdfService(
				() => stripe,
				() => ({ generate: vi.fn(async () => Promise.reject(new Error("Browserless KO"))) }),
				new RateLimiter(100, 1000),
				() => storage,
			);
			await failing.processPurchase(purchaseId);
			expect(await service.getStatus(downloadToken)).toMatchObject({
				status: "FAILED",
				errorMessage: PDF_FAILED_MESSAGE,
			});
			expect(await prismaTest.apiErrorEvent.findFirstOrThrow()).toMatchObject({
				path: "guest.generate",
				message: `Achat invité ${purchaseId} : Browserless KO`,
				userId: null,
			});

			await service.retry(downloadToken);
			await service.processPurchase(purchaseId);
			expect((await service.getStatus(downloadToken)).status).toBe("READY");
			await expect(service.retry(downloadToken)).rejects.toBeInstanceOf(ValidationError);
		});

		it("lien expiré", async () => {
			const { downloadToken, purchaseId } = await openCheckout();
			await service.fulfillPaidSession(paid(downloadToken));
			await prismaTest.guestPdfPurchase.update({
				where: { id: purchaseId },
				data: { expiresAt: new Date(Date.now() - 1000) },
			});

			expect(await service.getStatus(downloadToken)).toMatchObject({
				status: "EXPIRED",
				pdfUrl: null,
			});
		});

		it("webhook checkout.session.completed : paie la commande invité sans compte", async () => {
			process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
			const { downloadToken } = await openCheckout();
			const session = {
				id: "cs_guest_1",
				payment_status: "paid",
				metadata: { guestToken: downloadToken },
			};
			(stripe.webhooks.constructEvent as ReturnType<typeof vi.fn>).mockReturnValue({
				type: "checkout.session.completed",
				data: { object: session },
			});
			(stripe.checkout.sessions.retrieve as ReturnType<typeof vi.fn>).mockResolvedValue({
				...session,
				line_items: { data: [{ price: { id: "price_guest_base" } }] },
				amount_total: 399,
				currency: "eur",
				payment_intent: "pi_guest_1",
				customer_details: { email: "visiteur@example.com" },
			});

			const checkout = new StripeCheckoutService(() => stripe);
			const result = await checkout.handleWebhook(Buffer.from("{}"), "sig");

			expect(result).toEqual({ ignored: false, alreadyFulfilled: false });
			const order = await prismaTest.order.findUniqueOrThrow({
				where: { stripeSessionId: "cs_guest_1" },
			});
			expect(order).toMatchObject({
				status: "PAID",
				userId: null,
				customerEmail: "visiteur@example.com",
			});
		});

		it("jeton inconnu", async () => {
			await expect(service.getStatus("jeton-inconnu-123")).rejects.toBeInstanceOf(NotFoundError);
		});

		it("remboursement intégral : le lien ne livre plus rien", async () => {
			const { downloadToken, purchaseId } = await openCheckout();
			await service.fulfillPaidSession(paid(downloadToken));
			await service.processPurchase(purchaseId);

			const checkout = new StripeCheckoutService(() => stripe);
			await checkout.applyChargeRefund({
				paymentIntentId: "pi_guest_1",
				amountRefundedCents: 399,
				fullyRefunded: true,
			});

			expect(await service.getStatus(downloadToken)).toMatchObject({
				status: "REFUNDED",
				pdfUrl: null,
			});
			const stored = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchaseId },
			});
			expect(stored.pdfUrl).toBeNull();
			expect(stored.snapshot).toBeNull();
		});

		it("revokeOnRefund supprime le fichier stocké et le snapshot", async () => {
			const { downloadToken, purchaseId } = await openCheckout();
			await service.fulfillPaidSession(paid(downloadToken));
			await service.processPurchase(purchaseId);
			const order = await prismaTest.order.findUniqueOrThrow({
				where: { stripeSessionId: "cs_guest_1" },
			});

			await service.revokeOnRefund(order.id);

			expect(deleteIfManaged).toHaveBeenCalledWith(`/uploads/guest/${downloadToken}.pdf`);
			const stored = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchaseId },
			});
			expect(stored.pdfUrl).toBeNull();
		});
	});

	describe("getOffer", () => {
		it("expose le prix et la disponibilité", async () => {
			const template = await createTestTemplate();
			expect(await service.getOffer(template.id)).toEqual({ priceCents: 399, available: false });

			await setBaseOffer();
			expect(await service.getOffer(template.id)).toEqual({ priceCents: 399, available: true });
			await expect(service.getOffer("inconnu")).rejects.toBeInstanceOf(NotFoundError);
		});
	});
});
