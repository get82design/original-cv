import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "../../../generated/prisma/client";
import { prismaTest } from "../../../lib/prismaTest";
import { GuestPdfService } from "../../../src/services/billing/guestPdfService";
import type { StripeBillingClient } from "../../../src/services/billing/stripeCheckoutService";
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
const okProvider: PdfProvider = { generate: vi.fn(async () => Buffer.from("%PDF-1.4 test")) };

function mockStripe(): StripeBillingClient {
	let count = 0;
	return {
		customers: { create: vi.fn() },
		checkout: {
			sessions: {
				create: vi.fn(async () => {
					count += 1;
					return { id: `cs_retry_${count}`, url: "https://checkout.stripe.test/guest" };
				}),
				retrieve: vi.fn(),
			},
		},
		coupons: { create: vi.fn(async () => ({ id: "coupon_test" })) },
		webhooks: { constructEvent: vi.fn() },
	};
}

describe("guestPdfService — retry, remboursement, snapshot d'impression", () => {
	let service: GuestPdfService;

	beforeEach(async () => {
		process.env.NEXTAUTH_SECRET = "test-secret";
		process.env.PDF_PRINT_BASE_URL = "http://localhost:3001";
		put.mockClear();
		deleteIfManaged.mockClear();
		const stripe = mockStripe();
		service = new GuestPdfService(
			() => stripe,
			() => okProvider,
			new RateLimiter(100, 1000),
			() => storage,
		);
		await appSettingService.set(GUEST_PDF_SETTING_KEYS.stripePriceId, "price_guest_base");
		await appSettingService.set(GUEST_PDF_SETTING_KEYS.priceCents, "399");
	});

	async function openCheckout() {
		const template = await createTestTemplate();
		const { downloadToken } = await service.createCheckout(
			{ templateId: template.id, title: "Mon CV", photo: null },
			"ip",
			SALES_CONSENT,
		);
		const purchase = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
			where: { downloadToken },
		});
		return { downloadToken, purchase };
	}

	async function openPaidCheckout() {
		const opened = await openCheckout();
		const order = await prismaTest.order.findUniqueOrThrow({
			where: { id: opened.purchase.orderId },
		});
		await service.fulfillPaidSession({
			stripeSessionId: order.stripeSessionId,
			guestToken: opened.downloadToken,
			paidPriceId: "price_guest_base",
			amountCents: 399,
			paymentIntentId: `pi_${opened.purchase.id}`,
			email: "visiteur@example.com",
		});
		return opened;
	}

	const failPurchase = (id: string) =>
		prismaTest.guestPdfPurchase.update({
			where: { id },
			data: { status: "FAILED", errorMessage: "KO", finishedAt: new Date() },
		});

	describe("retry", () => {
		it("jeton inconnu → NotFound", async () => {
			await expect(service.retry("x".repeat(40))).rejects.toBeInstanceOf(NotFoundError);
		});

		it("refuse une commande non payée", async () => {
			const { downloadToken } = await openCheckout();

			await expect(service.retry(downloadToken)).rejects.toThrow("Cette commande n'est pas payée");
		});

		it("refuse une commande remboursée", async () => {
			const { downloadToken, purchase } = await openPaidCheckout();
			await failPurchase(purchase.id);
			await prismaTest.order.update({
				where: { id: purchase.orderId },
				data: { status: "REFUNDED" },
			});

			await expect(service.retry(downloadToken)).rejects.toThrow("Cette commande n'est pas payée");
		});

		it("refuse un lien expiré", async () => {
			const { downloadToken, purchase } = await openPaidCheckout();
			await failPurchase(purchase.id);
			await prismaTest.guestPdfPurchase.update({
				where: { id: purchase.id },
				data: { expiresAt: new Date(Date.now() - 1000) },
			});

			await expect(service.retry(downloadToken)).rejects.toThrow("Ce lien a expiré");
		});

		it("refuse quand le snapshot a été purgé", async () => {
			const { downloadToken, purchase } = await openPaidCheckout();
			await failPurchase(purchase.id);
			await prismaTest.guestPdfPurchase.update({
				where: { id: purchase.id },
				data: { snapshot: Prisma.DbNull },
			});

			await expect(service.retry(downloadToken)).rejects.toThrow(
				"Impossible de relancer cette génération",
			);
		});

		it("refuse quand la génération n'a pas échoué (PENDING) et ne change rien", async () => {
			const { downloadToken, purchase } = await openPaidCheckout();
			const before = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchase.id },
			});

			await expect(service.retry(downloadToken)).rejects.toThrow(
				"Impossible de relancer cette génération",
			);

			const after = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchase.id },
			});
			expect(after.status).toBe(before.status);
		});

		it("réinitialise un échec : PENDING, message et date de fin effacés", async () => {
			const { downloadToken, purchase } = await openPaidCheckout();
			await failPurchase(purchase.id);

			await service.retry(downloadToken);

			const after = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchase.id },
			});
			expect(after).toMatchObject({ status: "PENDING", errorMessage: null, finishedAt: null });
		});

		it("autorise aussi une commande partiellement remboursée", async () => {
			const { downloadToken, purchase } = await openPaidCheckout();
			await failPurchase(purchase.id);
			await prismaTest.order.update({
				where: { id: purchase.orderId },
				data: { status: "PARTIALLY_REFUNDED" },
			});

			await expect(service.retry(downloadToken)).resolves.toBeUndefined();
		});

		it("deux relances simultanées : une seule réinitialise", async () => {
			const { downloadToken, purchase } = await openPaidCheckout();
			await failPurchase(purchase.id);

			const results = await Promise.allSettled([
				service.retry(downloadToken),
				service.retry(downloadToken),
			]);

			expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
			expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
		});
	});

	describe("revokeOnRefund", () => {
		it("commande sans achat invité : no-op", async () => {
			await expect(service.revokeOnRefund("inconnue")).resolves.toBeUndefined();

			expect(deleteIfManaged).not.toHaveBeenCalled();
		});

		it("purge le snapshot et le lien, et supprime le fichier stocké", async () => {
			const { purchase } = await openPaidCheckout();
			await service.processPurchase(purchase.id);
			const ready = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchase.id },
			});
			deleteIfManaged.mockClear();

			await service.revokeOnRefund(purchase.orderId);

			const after = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchase.id },
			});
			expect(after.snapshot).toBeNull();
			expect(after.pdfUrl).toBeNull();
			expect(deleteIfManaged).toHaveBeenCalledWith(ready.pdfUrl);
		});

		it("achat sans fichier généré : purge sans erreur", async () => {
			const { purchase } = await openPaidCheckout();

			await service.revokeOnRefund(purchase.orderId);

			const after = await prismaTest.guestPdfPurchase.findUniqueOrThrow({
				where: { id: purchase.id },
			});
			expect(after.snapshot).toBeNull();
			expect(deleteIfManaged).toHaveBeenCalledWith(null);
		});
	});

	describe("getPrintSnapshot", () => {
		it("achat inconnu → NotFound", async () => {
			await expect(service.getPrintSnapshot("inconnu")).rejects.toBeInstanceOf(NotFoundError);
		});

		it("commande non payée → NotFound (jamais de rendu avant paiement)", async () => {
			const { purchase } = await openCheckout();

			await expect(service.getPrintSnapshot(purchase.id)).rejects.toBeInstanceOf(NotFoundError);
		});

		it("commande payée → snapshot du CV", async () => {
			const { purchase } = await openPaidCheckout();

			const snapshot = await service.getPrintSnapshot(purchase.id);

			expect(snapshot).toMatchObject({ title: "Mon CV" });
		});

		it("après remboursement intégral (snapshot purgé) → NotFound", async () => {
			const { purchase } = await openPaidCheckout();
			await service.revokeOnRefund(purchase.orderId);

			await expect(service.getPrintSnapshot(purchase.id)).rejects.toBeInstanceOf(NotFoundError);
		});
	});

	it("les erreurs métier sont des ValidationError", async () => {
		const { downloadToken } = await openCheckout();

		await expect(service.retry(downloadToken)).rejects.toBeInstanceOf(ValidationError);
	});
});
