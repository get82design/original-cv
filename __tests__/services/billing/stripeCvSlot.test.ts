import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import {
	type StripeBillingClient,
	StripeCheckoutService,
} from "../../../src/services/billing/stripeCheckoutService";
import { cvLimit } from "../../../src/services/commons/cvSlots";
import { ValidationError } from "../../../src/services/errors";
import { userService } from "../../../src/services/user/userService";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";
import { SALES_CONSENT } from "../../utils/sales-consent";

function mockStripe(): StripeBillingClient {
	return {
		customers: { create: vi.fn(async () => ({ id: "cus_slot" })) },
		checkout: {
			sessions: {
				create: vi.fn(async () => ({
					id: "cs_slot_1",
					url: "https://checkout.stripe.test/cs_slot_1",
				})),
				retrieve: vi.fn(),
			},
		},
		coupons: { create: vi.fn(async () => ({ id: "coupon_test" })) },
		webhooks: { constructEvent: vi.fn() },
	};
}

describe("emplacement CV (micro-achat)", () => {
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

	it("cvLimit additionne la base et les emplacements achetés", () => {
		expect(cvLimit({ maxCvs: 1, extraStorageSlots: 0 })).toBe(1);
		expect(cvLimit({ maxCvs: 2, extraStorageSlots: 3 })).toBe(5);
	});

	it("createCvSlotCheckout refuse si le Price Stripe n'est pas configuré", async () => {
		vi.stubEnv("STRIPE_CV_SLOT_PRICE_ID", "");
		const user = await createTestUser();
		await expect(service.createCvSlotCheckout(user.id, SALES_CONSENT)).rejects.toBeInstanceOf(
			ValidationError,
		);
		expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
	});

	it("createCvSlotCheckout refuse un chemin de retour externe", async () => {
		const user = await createTestUser();
		await expect(
			service.createCvSlotCheckout(user.id, SALES_CONSENT, "//evil.com"),
		).rejects.toMatchObject({
			message: "Chemin de retour invalide",
		});
	});

	it("createCvSlotCheckout ouvre le Checkout et enregistre une commande PENDING à 3 €", async () => {
		const user = await createTestUser();
		const res = await service.createCvSlotCheckout(user.id, SALES_CONSENT, "/profile");

		expect(res.url).toBe("https://checkout.stripe.test/cs_slot_1");
		expect(stripe.checkout.sessions.create).toHaveBeenCalledWith(
			expect.objectContaining({
				mode: "payment",
				line_items: [{ price: "price_slot", quantity: 1 }],
				metadata: { userId: user.id, cvSlot: "1" },
			}),
		);
		const order = await prismaTest.order.findUnique({ where: { stripeSessionId: "cs_slot_1" } });
		expect(order).toMatchObject({
			status: "PENDING",
			kind: "CV_SLOT",
			amountCents: 300,
			cvSlots: 1,
			stripePriceId: "price_slot",
		});
		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after?.extraStorageSlots).toBe(0);
	});

	it("fulfillPaidCvSlotSession ajoute 1 emplacement une seule fois", async () => {
		const user = await createTestUser();
		await service.createCvSlotCheckout(user.id, SALES_CONSENT);
		const input = {
			stripeSessionId: "cs_slot_1",
			userId: user.id,
			paidPriceId: "price_slot",
			amountCents: 300,
			paymentIntentId: "pi_slot_1",
		};

		expect(await service.fulfillPaidCvSlotSession(input)).toEqual({ alreadyFulfilled: false });
		expect(await service.fulfillPaidCvSlotSession(input)).toEqual({ alreadyFulfilled: true });

		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after?.extraStorageSlots).toBe(1);
		const orders = await prismaTest.order.findMany({ where: { userId: user.id } });
		expect(orders).toHaveLength(1);
		expect(orders[0]).toMatchObject({ status: "PAID", amountCents: 300 });
	});

	it("fulfillPaidCvSlotSession refuse un autre prix", async () => {
		const user = await createTestUser();
		await expect(
			service.fulfillPaidCvSlotSession({
				stripeSessionId: "cs_bad",
				userId: user.id,
				paidPriceId: "price_other",
			}),
		).rejects.toBeInstanceOf(ValidationError);
		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after?.extraStorageSlots).toBe(0);
	});

	it("fulfillPaidCvSlotSession refuse une commande d'un autre produit", async () => {
		const user = await createTestUser();
		await prismaTest.order.create({
			data: {
				userId: user.id,
				status: "PENDING",
				kind: "CREDIT_PACK",
				productLabel: "Pack",
				amountCents: 499,
				stripeSessionId: "cs_pack",
				stripePriceId: "price_slot",
			},
		});
		await expect(
			service.fulfillPaidCvSlotSession({
				stripeSessionId: "cs_pack",
				userId: user.id,
				paidPriceId: "price_slot",
			}),
		).rejects.toBeInstanceOf(ValidationError);
	});

	it("un emplacement acheté permet de créer un CV de plus", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		await prismaTest.cV.create({
			data: { userId: user.id, templateId: template.id, title: "CV 1" },
		});
		expect(await userService.canCreateCv(user.id)).toBe(false);

		await service.fulfillPaidCvSlotSession({
			stripeSessionId: "cs_slot_can",
			userId: user.id,
			paidPriceId: "price_slot",
		});
		expect(await userService.canCreateCv(user.id)).toBe(true);
	});

	it("applyChargeRefund intégral reprend l'emplacement s'il est libre", async () => {
		const user = await createTestUser();
		await service.fulfillPaidCvSlotSession({
			stripeSessionId: "cs_slot_ref",
			userId: user.id,
			paidPriceId: "price_slot",
			amountCents: 300,
			paymentIntentId: "pi_slot_ref",
		});

		await service.applyChargeRefund({
			paymentIntentId: "pi_slot_ref",
			amountRefundedCents: 300,
			fullyRefunded: true,
		});

		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after?.extraStorageSlots).toBe(0);
		const order = await prismaTest.order.findUnique({
			where: { stripePaymentIntentId: "pi_slot_ref" },
		});
		expect(order).toMatchObject({ status: "REFUNDED", slotsReclaimed: 1 });
	});

	it("applyChargeRefund intégral ne reprend pas un emplacement occupé par un CV", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		await service.fulfillPaidCvSlotSession({
			stripeSessionId: "cs_slot_used",
			userId: user.id,
			paidPriceId: "price_slot",
			amountCents: 300,
			paymentIntentId: "pi_slot_used",
		});
		// maxCvs = 1 + 1 emplacement acheté = 2 CV, dont 2 créés
		await prismaTest.cV.create({ data: { userId: user.id, templateId: template.id, title: "A" } });
		await prismaTest.cV.create({ data: { userId: user.id, templateId: template.id, title: "B" } });

		await service.applyChargeRefund({
			paymentIntentId: "pi_slot_used",
			amountRefundedCents: 300,
			fullyRefunded: true,
		});

		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after?.extraStorageSlots).toBe(1);
		expect(await prismaTest.cV.count({ where: { userId: user.id } })).toBe(2);
		const order = await prismaTest.order.findUnique({
			where: { stripePaymentIntentId: "pi_slot_used" },
		});
		expect(order).toMatchObject({ status: "REFUNDED", slotsReclaimed: 0 });
	});

	it("applyChargeRefund partiel garde l'emplacement", async () => {
		const user = await createTestUser();
		await service.fulfillPaidCvSlotSession({
			stripeSessionId: "cs_slot_part",
			userId: user.id,
			paidPriceId: "price_slot",
			amountCents: 300,
			paymentIntentId: "pi_slot_part",
		});
		await service.applyChargeRefund({
			paymentIntentId: "pi_slot_part",
			amountRefundedCents: 100,
			fullyRefunded: false,
		});
		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after?.extraStorageSlots).toBe(1);
	});

	it("handleWebhook route un paiement emplacement vers l'ajout de slot", async () => {
		vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_test");
		const user = await createTestUser();
		await service.createCvSlotCheckout(user.id, SALES_CONSENT);

		(stripe.checkout.sessions.retrieve as ReturnType<typeof vi.fn>).mockResolvedValue({
			id: "cs_slot_1",
			amount_total: 300,
			currency: "eur",
			payment_intent: "pi_slot_wh",
			customer: "cus_slot",
			line_items: { data: [{ price: { id: "price_slot" } }] },
		});
		(stripe.webhooks.constructEvent as ReturnType<typeof vi.fn>).mockReturnValueOnce({
			type: "checkout.session.completed",
			data: {
				object: {
					id: "cs_slot_1",
					payment_status: "paid",
					metadata: { userId: user.id, cvSlot: "1" },
				},
			},
		});

		const res = await service.handleWebhook(Buffer.from("{}"), "sig");
		expect(res).toEqual({ ignored: false, alreadyFulfilled: false });
		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after?.extraStorageSlots).toBe(1);
	});
});
