import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { adminCvSlotOfferService } from "../../../src/services/admin/adminCvSlotOfferService";
import {
	type StripeBillingClient,
	StripeCheckoutService,
} from "../../../src/services/billing/stripeCheckoutService";
import { getCvSlotOffer } from "../../../src/services/commons/cvSlots";
import { ValidationError } from "../../../src/services/errors";
import { createTestUser } from "../../utils/create-test-user";
import { SALES_CONSENT } from "../../utils/sales-consent";

const NO_CREDITS = { costPaidCredits: null, costFreeCredits: null } as const;

describe("adminCvSlotOfferService", () => {
	beforeEach(() => {
		vi.stubEnv("STRIPE_CV_SLOT_PRICE_ID", "");
		vi.stubEnv("CV_SLOT_PRICE_CENTS", "");
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it("sans réglage ni env : 3 €, vente fermée, aucun prix en crédits", async () => {
		expect(await getCvSlotOffer()).toEqual({
			priceCents: 300,
			stripePriceId: null,
			...NO_CREDITS,
		});
		expect(await adminCvSlotOfferService.getOffer()).toMatchObject({
			priceCents: 300,
			stripePriceId: null,
			configured: { priceCents: null, stripePriceId: null },
		});
	});

	it("l'env sert de repli pour le prix et le Price", async () => {
		vi.stubEnv("STRIPE_CV_SLOT_PRICE_ID", "price_env");
		vi.stubEnv("CV_SLOT_PRICE_CENTS", "250");
		expect(await getCvSlotOffer()).toEqual({
			priceCents: 250,
			stripePriceId: "price_env",
			...NO_CREDITS,
		});
	});

	it("updateOffer pose prix, Price et coûts en crédits, prioritaires sur l'env", async () => {
		vi.stubEnv("STRIPE_CV_SLOT_PRICE_ID", "price_env");
		const res = await adminCvSlotOfferService.updateOffer({
			priceCents: 400,
			stripePriceId: " price_admin1 ",
			costPaidCredits: 3,
			costFreeCredits: 6,
		});
		expect(res).toMatchObject({
			priceCents: 400,
			stripePriceId: "price_admin1",
			costPaidCredits: 3,
			costFreeCredits: 6,
			configured: { priceCents: 400, stripePriceId: "price_admin1" },
		});
		expect(await getCvSlotOffer()).toEqual({
			priceCents: 400,
			stripePriceId: "price_admin1",
			costPaidCredits: 3,
			costFreeCredits: 6,
		});
	});

	it("updateOffer avec null revient à l'env et retire les options en crédits", async () => {
		vi.stubEnv("STRIPE_CV_SLOT_PRICE_ID", "price_env");
		await adminCvSlotOfferService.updateOffer({
			priceCents: 400,
			stripePriceId: "price_admin1",
			costPaidCredits: 3,
			costFreeCredits: 6,
		});
		await adminCvSlotOfferService.updateOffer({
			priceCents: null,
			stripePriceId: "",
			...NO_CREDITS,
		});

		expect(await prismaTest.appSetting.count()).toBe(0);
		expect(await getCvSlotOffer()).toEqual({
			priceCents: 300,
			stripePriceId: "price_env",
			...NO_CREDITS,
		});
	});

	it("updateOffer refuse des valeurs invalides, sans rien enregistrer", async () => {
		const base = { priceCents: 300, stripePriceId: null, ...NO_CREDITS };
		for (const bad of [
			{ ...base, priceCents: 0 },
			{ ...base, priceCents: 1_000_000 },
			{ ...base, stripePriceId: "prod_123" },
			{ ...base, costPaidCredits: 0 },
			{ ...base, costFreeCredits: 1.5 },
			{ ...base, costFreeCredits: 5_000 },
		]) {
			await expect(adminCvSlotOfferService.updateOffer(bad)).rejects.toBeInstanceOf(
				ValidationError,
			);
		}
		expect(await prismaTest.appSetting.count()).toBe(0);
	});

	it("un achat utilise le Price posé en admin", async () => {
		await adminCvSlotOfferService.updateOffer({
			priceCents: 500,
			stripePriceId: "price_admin2",
			...NO_CREDITS,
		});
		const create = vi.fn(async () => ({ id: "cs_admin_slot", url: "https://stripe.test/x" }));
		const stripe = {
			customers: { create: vi.fn(async () => ({ id: "cus_x" })) },
			checkout: { sessions: { create, retrieve: vi.fn() } },
			coupons: { create: vi.fn(async () => ({ id: "coupon_test" })) },
			webhooks: { constructEvent: vi.fn() },
		} as unknown as StripeBillingClient;
		const service = new StripeCheckoutService(() => stripe);
		const user = await createTestUser();

		await service.createCvSlotCheckout(user.id, SALES_CONSENT);

		expect(create).toHaveBeenCalledWith(
			expect.objectContaining({ line_items: [{ price: "price_admin2", quantity: 1 }] }),
		);
		const order = await prismaTest.order.findUnique({
			where: { stripeSessionId: "cs_admin_slot" },
		});
		expect(order).toMatchObject({ amountCents: 500, stripePriceId: "price_admin2" });
	});
});
