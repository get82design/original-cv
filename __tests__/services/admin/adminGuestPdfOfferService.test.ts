import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { adminGuestPdfOfferService } from "../../../src/services/admin/adminGuestPdfOfferService";
import { adminOrderService } from "../../../src/services/admin/adminOrderService";
import { getGuestPdfBaseOffer } from "../../../src/services/commons/guestPdf";
import { ValidationError } from "../../../src/services/errors";

describe("adminGuestPdfOfferService", () => {
	beforeEach(() => {
		vi.stubEnv("STRIPE_GUEST_PDF_PRICE_ID", "");
		vi.stubEnv("GUEST_PDF_PRICE_CENTS", "");
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it("sans réglage ni env : 3,99 € et vente fermée", async () => {
		expect(await getGuestPdfBaseOffer()).toEqual({ priceCents: 399, stripePriceId: null });
		expect(await adminGuestPdfOfferService.getOffer()).toMatchObject({
			configured: { priceCents: null, stripePriceId: null },
		});
	});

	it("repli sur l'env puis réglage admin prioritaire", async () => {
		vi.stubEnv("STRIPE_GUEST_PDF_PRICE_ID", "price_env");
		vi.stubEnv("GUEST_PDF_PRICE_CENTS", "450");
		expect(await getGuestPdfBaseOffer()).toEqual({ priceCents: 450, stripePriceId: "price_env" });

		await adminGuestPdfOfferService.updateOffer({ priceCents: 500, stripePriceId: "price_admin" });
		expect(await getGuestPdfBaseOffer()).toEqual({ priceCents: 500, stripePriceId: "price_admin" });

		await adminGuestPdfOfferService.updateOffer({ priceCents: null, stripePriceId: null });
		expect(await getGuestPdfBaseOffer()).toEqual({ priceCents: 450, stripePriceId: "price_env" });
	});

	it("refuse un prix ou un Price invalide", async () => {
		await expect(
			adminGuestPdfOfferService.updateOffer({ priceCents: 0, stripePriceId: null }),
		).rejects.toBeInstanceOf(ValidationError);
		await expect(
			adminGuestPdfOfferService.updateOffer({ priceCents: 100_001, stripePriceId: null }),
		).rejects.toBeInstanceOf(ValidationError);
		await expect(
			adminGuestPdfOfferService.updateOffer({ priceCents: 399, stripePriceId: "prod_123" }),
		).rejects.toBeInstanceOf(ValidationError);
	});
});

describe("adminOrderService — achats sans compte", () => {
	it("liste l'email Checkout d'un invité et le retrouve par recherche", async () => {
		await prismaTest.order.create({
			data: {
				userId: null,
				status: "PAID",
				kind: "GUEST_PDF",
				productLabel: "Impression CV — Test",
				amountCents: 399,
				stripeSessionId: "cs_guest_admin",
				stripePriceId: "price_x",
				customerEmail: "visiteur@example.com",
				paidAt: new Date(),
			},
		});

		const all = await adminOrderService.listOrders({ period: "all" });
		expect(all.items[0]).toMatchObject({
			userId: null,
			userEmail: null,
			customerEmail: "visiteur@example.com",
		});

		const found = await adminOrderService.listOrders({ period: "all", search: "visiteur@" });
		expect(found.total).toBe(1);
		const none = await adminOrderService.listOrders({ period: "all", search: "autre@" });
		expect(none.total).toBe(0);
	});
});
