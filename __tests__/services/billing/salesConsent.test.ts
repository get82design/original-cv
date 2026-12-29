import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { GuestPdfService } from "../../../src/services/billing/guestPdfService";
import {
	type StripeBillingClient,
	StripeCheckoutService,
} from "../../../src/services/billing/stripeCheckoutService";
import { RateLimiter } from "../../../src/services/commons/rateLimit";
import { ValidationError } from "../../../src/services/errors";
import { CGV_VERSION, type SalesConsent } from "../../../src/utils/salesTerms";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";
import { SALES_CONSENT } from "../../utils/sales-consent";

let sessionCount = 0;

function mockStripe(): StripeBillingClient {
	return {
		customers: { create: vi.fn(async () => ({ id: `cus_consent_${++sessionCount}` })) },
		checkout: {
			sessions: {
				create: vi.fn(async () => ({
					id: `cs_consent_${++sessionCount}`,
					url: "https://checkout.stripe.test/consent",
				})),
				retrieve: vi.fn(),
			},
		},
		coupons: { create: vi.fn(async () => ({ id: "coupon_test" })) },
		webhooks: { constructEvent: vi.fn() },
	};
}

const REFUSED: [string, SalesConsent | undefined, string][] = [
	["accord absent", undefined, "Vous devez accepter"],
	["CGV non acceptées", { ...SALES_CONSENT, termsAccepted: false }, "Vous devez accepter"],
	[
		"exécution immédiate non demandée",
		{ ...SALES_CONSENT, immediateExecutionAccepted: false },
		"Vous devez accepter",
	],
	["version périmée", { ...SALES_CONSENT, termsVersion: "2020-01-01" }, "ont changé"],
];

describe("accord CGV avant paiement", () => {
	let stripe: StripeBillingClient;

	/** Les quatre créations de Checkout, prêtes à réussir si l'accord est valide. */
	async function checkouts() {
		const user = await createTestUser();
		const pack = await prismaTest.creditPack.create({
			data: {
				name: "Pack",
				priceCents: 500,
				downloadCredits: 5,
				freeDownloads: 0,
				stripePriceId: "price_pack",
			},
		});
		const template = await createTestTemplate();
		await prismaTest.cVTemplate.update({
			where: { id: template.id },
			data: { isActive: true, isPremium: true, priceCents: 700, stripePriceId: "price_tpl" },
		});
		const service = new StripeCheckoutService(() => stripe);
		const guest = new GuestPdfService(
			() => stripe,
			undefined,
			new RateLimiter(100, 60_000),
			undefined,
		);
		return [
			["pack", (c) => service.createCreditPackCheckout(user.id, pack.id, c)],
			["modèle", (c) => service.createTemplateUnlockCheckout(user.id, template.id, c)],
			["emplacement", (c) => service.createCvSlotCheckout(user.id, c)],
			[
				"PDF sans compte",
				(c) => guest.createCheckout({ templateId: template.id, title: "CV", photo: null }, "ip", c),
			],
		] as [string, (c: SalesConsent) => Promise<unknown>][];
	}

	beforeEach(() => {
		vi.stubEnv("STRIPE_CV_SLOT_PRICE_ID", "price_slot");
		stripe = mockStripe();
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it.each(REFUSED)(
		"%s : les quatre Checkouts refusent, sans Stripe ni commande",
		async (_l, consent, message) => {
			for (const [label, open] of await checkouts()) {
				const attempt = open(consent as SalesConsent);
				await expect(attempt, label).rejects.toBeInstanceOf(ValidationError);
				await expect(attempt, label).rejects.toThrow(message);
			}
			expect(stripe.customers.create).not.toHaveBeenCalled();
			expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
			expect(await prismaTest.order.count()).toBe(0);
		},
	);

	it("enregistre la version acceptée et la date du serveur sur les quatre commandes", async () => {
		const before = Date.now();
		for (const [, open] of await checkouts()) await open(SALES_CONSENT);

		const orders = await prismaTest.order.findMany();
		expect(orders.map((o) => o.kind).sort()).toEqual([
			"CREDIT_PACK",
			"CV_SLOT",
			"GUEST_PDF",
			"TEMPLATE_UNLOCK",
		]);
		for (const order of orders) {
			expect(order.termsVersion).toBe(CGV_VERSION);
			expect(order.termsAcceptedAt?.getTime()).toBeGreaterThanOrEqual(before);
			expect(order.termsAcceptedAt?.getTime()).toBeLessThanOrEqual(Date.now());
		}
	});
});
