import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import {
	type StripeBillingClient,
	StripeCheckoutService,
} from "../../../src/services/billing/stripeCheckoutService";
import { ValidationError } from "../../../src/services/errors";
import { createTestUser } from "../../utils/create-test-user";

function mockStripe(): StripeBillingClient {
	return {
		customers: { create: vi.fn(async () => ({ id: "cus_test" })) },
		checkout: { sessions: { create: vi.fn(), retrieve: vi.fn() } },
		coupons: { create: vi.fn(async () => ({ id: "coupon_test" })) },
		webhooks: { constructEvent: vi.fn() },
	};
}

describe("stripeCheckoutService.handleWebhook — erreurs et cas ignorés", () => {
	const savedSecret = process.env.STRIPE_WEBHOOK_SECRET;
	let stripe: StripeBillingClient;
	let service: StripeCheckoutService;
	let constructEvent: ReturnType<typeof vi.fn>;
	let retrieve: ReturnType<typeof vi.fn>;

	const send = () => service.handleWebhook(Buffer.from("{}"), "sig");
	const event = (type: string, object: Record<string, unknown>) =>
		constructEvent.mockReturnValueOnce({ type, data: { object } });

	beforeEach(() => {
		process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
		stripe = mockStripe();
		service = new StripeCheckoutService(() => stripe);
		constructEvent = stripe.webhooks.constructEvent as ReturnType<typeof vi.fn>;
		retrieve = stripe.checkout.sessions.retrieve as ReturnType<typeof vi.fn>;
	});

	afterEach(() => {
		if (savedSecret === undefined) delete process.env.STRIPE_WEBHOOK_SECRET;
		else process.env.STRIPE_WEBHOOK_SECRET = savedSecret;
	});

	describe("configuration et signature", () => {
		it.each([undefined, "", "   "])("refuse sans secret configuré (%j)", async (secret) => {
			if (secret === undefined) delete process.env.STRIPE_WEBHOOK_SECRET;
			else process.env.STRIPE_WEBHOOK_SECRET = secret;

			await expect(send()).rejects.toThrow("Webhook Stripe non configuré");
			expect(constructEvent).not.toHaveBeenCalled();
		});

		it.each(["", "   "])("refuse une signature vide (%j)", async (signature) => {
			await expect(service.handleWebhook(Buffer.from("{}"), signature)).rejects.toThrow(
				"Signature Stripe manquante",
			);
			expect(constructEvent).not.toHaveBeenCalled();
		});

		it("refuse une signature que Stripe rejette", async () => {
			constructEvent.mockImplementationOnce(() => {
				throw new Error("No signatures found");
			});

			const err = await send().catch((e) => e);

			expect(err).toBeInstanceOf(ValidationError);
			expect(err.message).toBe("Signature Stripe invalide");
		});

		it("transmet corps, signature et secret à Stripe", async () => {
			event("payment_intent.created", {});
			const body = Buffer.from("corps");

			await service.handleWebhook(body, "sig-abc");

			expect(constructEvent).toHaveBeenCalledWith(body, "sig-abc", "whsec_test");
		});
	});

	describe("événements sans effet ou incomplets", () => {
		it("ignore un type d'événement inconnu", async () => {
			event("customer.created", {});

			await expect(send()).resolves.toEqual({ ignored: true });
		});

		it.each(["checkout.session.expired", "checkout.session.async_payment_failed"])(
			"%s sans id de session → erreur",
			async (type) => {
				event(type, {});

				await expect(send()).rejects.toThrow("Session Stripe incomplète");
			},
		);

		it("charge.refunded sans PaymentIntent → erreur", async () => {
			event("charge.refunded", { amount_refunded: 100, refunded: true });

			await expect(send()).rejects.toThrow("PaymentIntent manquant");
		});

		it("checkout.session.async_payment_failed expire la commande sans rien créditer", async () => {
			const user = await createTestUser();
			const order = await prismaTest.order.create({
				data: {
					userId: user.id,
					stripeSessionId: "cs_async_failed",
					status: "PENDING",
					productLabel: "Pack test",
					amountCents: 499,
					stripePriceId: "price_ok",
				},
			});
			event("checkout.session.async_payment_failed", { id: "cs_async_failed" });

			await expect(send()).resolves.toEqual({ ignored: false });

			const after = await prismaTest.order.findUniqueOrThrow({ where: { id: order.id } });
			expect(after.status).toBe("EXPIRED");
			expect(
				(await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } })).downloadCredits,
			).toBe(0);
		});
	});

	describe("checkout.session.completed", () => {
		it.each(["unpaid", "no_payment_required", undefined])(
			"ignore une session non payée (%s) sans appeler Stripe",
			async (payment_status) => {
				event("checkout.session.completed", {
					id: "cs_1",
					payment_status,
					metadata: { userId: "u", creditPackId: "p" },
				});

				await expect(send()).resolves.toEqual({ ignored: true });
				expect(retrieve).not.toHaveBeenCalled();
			},
		);

		it.each([
			["sans id", { payment_status: "paid", metadata: { userId: "u", creditPackId: "p" } }],
			["sans userId", { id: "cs_1", payment_status: "paid", metadata: { creditPackId: "p" } }],
			[
				"userId blanc",
				{ id: "cs_1", payment_status: "paid", metadata: { userId: "  ", creditPackId: "p" } },
			],
			["sans produit", { id: "cs_1", payment_status: "paid", metadata: { userId: "u" } }],
			["sans metadata", { id: "cs_1", payment_status: "paid" }],
			[
				"cvSlot différent de « 1 »",
				{ id: "cs_1", payment_status: "paid", metadata: { userId: "u", cvSlot: "0" } },
			],
		])("session payée incomplète (%s) → erreur, sans appeler Stripe", async (_label, session) => {
			event("checkout.session.completed", session);

			await expect(send()).rejects.toThrow("Session Stripe incomplète");
			expect(retrieve).not.toHaveBeenCalled();
		});

		it.each([
			["sans line_items", { id: "cs_1" }],
			["line_items vide", { id: "cs_1", line_items: { data: [] } }],
			["ligne sans prix", { id: "cs_1", line_items: { data: [{}] } }],
		])("session complète sans prix (%s) → erreur", async (_label, full) => {
			retrieve.mockResolvedValueOnce(full);
			event("checkout.session.completed", {
				id: "cs_1",
				payment_status: "paid",
				metadata: { userId: "u", creditPackId: "p" },
			});

			await expect(send()).rejects.toThrow("Prix Stripe manquant sur la session");
			expect(retrieve).toHaveBeenCalledWith("cs_1", { expand: ["line_items"] });
		});

		it("accepte un paiement d'emplacement CV (cvSlot=1) sans pack ni modèle", async () => {
			retrieve.mockResolvedValueOnce({ id: "cs_1" });
			event("checkout.session.completed", {
				id: "cs_1",
				payment_status: "paid",
				metadata: { userId: "u", cvSlot: "1" },
			});

			// la session est jugée complète : l'échec vient ensuite du prix manquant
			await expect(send()).rejects.toThrow("Prix Stripe manquant sur la session");
		});
	});

	describe("checkout.session.completed — impression invité", () => {
		it("session invité sans id → erreur", async () => {
			event("checkout.session.completed", {
				payment_status: "paid",
				metadata: { guestToken: "tok" },
			});

			await expect(send()).rejects.toThrow("Session Stripe incomplète");
			expect(retrieve).not.toHaveBeenCalled();
		});

		it("session invité sans prix → erreur", async () => {
			retrieve.mockResolvedValueOnce({ id: "cs_g", line_items: { data: [] } });
			event("checkout.session.completed", {
				id: "cs_g",
				payment_status: "paid",
				metadata: { guestToken: " tok " },
			});

			await expect(send()).rejects.toThrow("Prix Stripe manquant sur la session");
		});

		it("jeton invité blanc : traité comme un paiement classique (incomplet sans userId)", async () => {
			event("checkout.session.completed", {
				id: "cs_g",
				payment_status: "paid",
				metadata: { guestToken: "   " },
			});

			await expect(send()).rejects.toThrow("Session Stripe incomplète");
		});

		it("session invité non payée → ignorée", async () => {
			event("checkout.session.completed", {
				id: "cs_g",
				payment_status: "unpaid",
				metadata: { guestToken: "tok" },
			});

			await expect(send()).resolves.toEqual({ ignored: true });
			expect(retrieve).not.toHaveBeenCalled();
		});
	});
});
