import { beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import {
	type StripeBillingClient,
	StripeCheckoutService,
} from "../../../src/services/billing/stripeCheckoutService";
import { NotFoundError, ValidationError } from "../../../src/services/errors";
import { createTestUser } from "../../utils/create-test-user";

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

		await expect(service.createCreditPackCheckout(user.id, pack.id)).rejects.toMatchObject({
			message: "Ce pack n'est pas disponible à l'achat",
		});
		await expect(service.createCreditPackCheckout(user.id, pack.id)).rejects.toBeInstanceOf(
			ValidationError,
		);
	});

	it("createCreditPackCheckout refuse un pack sans stripePriceId", async () => {
		const user = await createTestUser();
		const pack = await createPack({ name: "Sans prix", stripePriceId: null });

		await expect(service.createCreditPackCheckout(user.id, pack.id)).rejects.toMatchObject({
			message: "Ce pack n'est pas encore en vente",
		});
	});

	it("createCreditPackCheckout crée le client Stripe puis le réutilise", async () => {
		const user = await createTestUser();
		const pack = await createPack({ name: "Pack", stripePriceId: "price_abc" });

		const first = await service.createCreditPackCheckout(user.id, pack.id);
		expect(first.url).toBe("https://checkout.stripe.test/cs_test");
		expect(stripe.customers.create).toHaveBeenCalledTimes(1);

		const stored = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(stored?.customerId).toBe("cus_test");

		await service.createCreditPackCheckout(user.id, pack.id);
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
		await service.createCreditPackCheckout(user.id, pack.id);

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
		await service.createCreditPackCheckout(user.id, pack.id);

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
		await service.createCreditPackCheckout(user.id, pack.id);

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
});
