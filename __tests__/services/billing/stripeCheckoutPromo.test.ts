import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { promotionService } from "../../../src/services/billing/promotionService";
import {
	type StripeBillingClient,
	StripeCheckoutService,
} from "../../../src/services/billing/stripeCheckoutService";
import { ValidationError } from "../../../src/services/errors";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";
import { SALES_CONSENT } from "../../utils/sales-consent";

let sessionCount = 0;
let customerCount = 0;

function mockStripe(): StripeBillingClient {
	return {
		customers: { create: vi.fn(async () => ({ id: `cus_promo_${++customerCount}` })) },
		checkout: {
			sessions: {
				create: vi.fn(async () => {
					sessionCount += 1;
					return {
						id: `cs_promo_${sessionCount}`,
						url: `https://checkout.stripe.test/cs_promo_${sessionCount}`,
					};
				}),
				retrieve: vi.fn(),
			},
		},
		coupons: { create: vi.fn(async () => ({ id: "coupon_promo" })) },
		webhooks: { constructEvent: vi.fn() },
	};
}

function promo(data: Record<string, unknown> = {}) {
	return prismaTest.promotion.create({
		data: {
			name: "Soldes",
			scope: "SITE",
			discountType: "PERCENT",
			discountValue: 20,
			...data,
		},
	});
}

describe("Checkout avec promotions", () => {
	let stripe: StripeBillingClient;
	let service: StripeCheckoutService;

	beforeEach(() => {
		vi.stubEnv("STRIPE_CV_SLOT_PRICE_ID", "price_slot");
		stripe = mockStripe();
		service = new StripeCheckoutService(() => stripe);
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	async function pack() {
		return prismaTest.creditPack.create({
			data: { name: "Pack 5", priceCents: 1000, downloadCredits: 5, stripePriceId: "price_pack" },
		});
	}

	it("sans promo : pas de coupon, commande au prix catalogue", async () => {
		const user = await createTestUser();
		const p = await pack();
		await service.createCreditPackCheckout(user.id, p.id, SALES_CONSENT);

		expect(stripe.coupons.create).not.toHaveBeenCalled();
		const call = vi.mocked(stripe.checkout.sessions.create).mock.calls[0]?.[0];
		expect(call).not.toHaveProperty("discounts");
		const order = await prismaTest.order.findFirstOrThrow({ where: { userId: user.id } });
		expect(order).toMatchObject({
			amountCents: 1000,
			listAmountCents: 1000,
			discountCents: 0,
			promotionId: null,
		});
	});

	it("promo site : coupon du montant exact, Price d'origine conservé, trace sur la commande", async () => {
		const user = await createTestUser();
		const p = await pack();
		const sale = await promo();
		await service.createCreditPackCheckout(user.id, p.id, SALES_CONSENT);

		expect(stripe.coupons.create).toHaveBeenCalledWith(
			expect.objectContaining({
				amount_off: 200,
				currency: "eur",
				duration: "once",
				max_redemptions: 1,
				name: "Soldes",
			}),
		);
		expect(stripe.checkout.sessions.create).toHaveBeenCalledWith(
			expect.objectContaining({
				line_items: [{ price: "price_pack", quantity: 1 }],
				discounts: [{ coupon: "coupon_promo" }],
			}),
		);
		const order = await prismaTest.order.findFirstOrThrow({ where: { userId: user.id } });
		expect(order).toMatchObject({
			status: "PENDING",
			amountCents: 800,
			listAmountCents: 1000,
			discountCents: 200,
			promotionId: sale.id,
		});
	});

	it("code promo plus avantageux : appliqué", async () => {
		const user = await createTestUser();
		const p = await pack();
		await promo({ discountValue: 10 });
		const code = await promo({ scope: "CODE", code: "BIG", discountValue: 50 });
		await service.createCreditPackCheckout(user.id, p.id, SALES_CONSENT, "big");

		const order = await prismaTest.order.findFirstOrThrow({ where: { userId: user.id } });
		expect(order).toMatchObject({ amountCents: 500, promotionId: code.id });
	});

	it("code invalide : erreur, aucun appel Stripe, aucune commande", async () => {
		const user = await createTestUser();
		const p = await pack();
		await expect(
			service.createCreditPackCheckout(user.id, p.id, SALES_CONSENT, "NOPE"),
		).rejects.toBeInstanceOf(ValidationError);
		expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
		expect(stripe.customers.create).not.toHaveBeenCalled();
		expect(await prismaTest.order.count()).toBe(0);
	});

	it("template premium : promo article appliquée", async () => {
		const user = await createTestUser();
		const t = await createTestTemplate();
		await prismaTest.cVTemplate.update({
			where: { id: t.id },
			data: { isPremium: true, isActive: true, priceCents: 500, stripePriceId: "price_tpl" },
		});
		const item = await promo({
			scope: "ITEM",
			targetKind: "TEMPLATE_UNLOCK",
			targetId: t.id,
			discountType: "AMOUNT",
			discountValue: 100,
		});
		await service.createTemplateUnlockCheckout(user.id, t.id, SALES_CONSENT);

		const order = await prismaTest.order.findFirstOrThrow({ where: { userId: user.id } });
		expect(order).toMatchObject({
			kind: "TEMPLATE_UNLOCK",
			amountCents: 400,
			listAmountCents: 500,
			promotionId: item.id,
		});
	});

	it("emplacement CV : promo site appliquée, remise bornée au minimum Stripe", async () => {
		const user = await createTestUser();
		await promo({ discountType: "AMOUNT", discountValue: 5000 });
		await service.createCvSlotCheckout(user.id, SALES_CONSENT);

		const order = await prismaTest.order.findFirstOrThrow({ where: { userId: user.id } });
		expect(order).toMatchObject({ kind: "CV_SLOT", listAmountCents: 300, amountCents: 50 });
	});

	it("plafond par compte : le 2e achat n'a plus la promo", async () => {
		const user = await createTestUser();
		const p = await pack();
		await promo({ maxPerUser: 1 });
		await service.createCreditPackCheckout(user.id, p.id, SALES_CONSENT);
		await service.createCreditPackCheckout(user.id, p.id, SALES_CONSENT);

		const orders = await prismaTest.order.findMany({
			where: { userId: user.id },
			orderBy: { createdAt: "asc" },
		});
		expect(orders.map((o) => o.amountCents)).toEqual([800, 1000]);
		expect(stripe.coupons.create).toHaveBeenCalledTimes(1);
	});

	it("plafond global tenu sous concurrence : une seule commande obtient la promo", async () => {
		const [a, b] = [await createTestUser(), await createTestUser()];
		const p = await pack();
		await promo({ scope: "CODE", code: "LAST", maxRedemptions: 1 });

		const results = await Promise.allSettled([
			service.createCreditPackCheckout(a.id, p.id, SALES_CONSENT, "LAST"),
			service.createCreditPackCheckout(b.id, p.id, SALES_CONSENT, "LAST"),
		]);

		expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
		const rejected = results.find((r) => r.status === "rejected");
		expect(rejected?.status === "rejected" && rejected.reason).toBeInstanceOf(ValidationError);
		expect(await prismaTest.order.count({ where: { promotionId: { not: null } } })).toBe(1);
	});

	it("remboursement intégral : la promo libère sa place", async () => {
		const user = await createTestUser();
		const p = await pack();
		const sale = await promo({ maxRedemptions: 1 });
		await service.createCreditPackCheckout(user.id, p.id, SALES_CONSENT);
		await prismaTest.order.updateMany({
			where: { promotionId: sale.id },
			data: { status: "REFUNDED" },
		});

		const q = await promotionService.quote({
			kind: "CREDIT_PACK",
			itemId: p.id,
			listPriceCents: 1000,
			userId: user.id,
		});
		expect(q.promotionId).toBe(sale.id);
	});
});
