import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { adminDashboardService } from "../../../src/services/admin/adminDashboardService";
import {
	adminOrderService,
	stripePaymentDashboardUrl,
} from "../../../src/services/admin/adminOrderService";
import { createTestUser } from "../../utils/create-test-user";

describe("admin ventes", () => {
	it("CA nette : seules les commandes payées de la période, remboursements déduits", async () => {
		const user = await createTestUser();
		const now = new Date("2026-10-08T12:00:00.000Z");
		const old = new Date("2026-08-01T12:00:00.000Z");

		await prismaTest.order.createMany({
			data: [
				{
					userId: user.id,
					status: "PAID",
					productLabel: "Pack 10",
					amountCents: 1000,
					stripeSessionId: "cs_paid",
					stripePriceId: "price_a",
					paidAt: now,
					createdAt: now,
				},
				{
					userId: user.id,
					status: "REFUNDED",
					productLabel: "Pack remboursé",
					amountCents: 500,
					refundedAmountCents: 500,
					stripeSessionId: "cs_refunded",
					stripePriceId: "price_b",
					paidAt: now,
					createdAt: now,
				},
				{
					userId: user.id,
					status: "PARTIALLY_REFUNDED",
					productLabel: "Pack partiel",
					amountCents: 800,
					refundedAmountCents: 200,
					stripeSessionId: "cs_partial",
					stripePriceId: "price_c",
					paidAt: now,
					createdAt: now,
				},
				{
					userId: user.id,
					status: "PENDING",
					productLabel: "En attente",
					amountCents: 999,
					stripeSessionId: "cs_pending",
					stripePriceId: "price_d",
					createdAt: now,
				},
				{
					userId: user.id,
					status: "EXPIRED",
					productLabel: "Expirée",
					amountCents: 999,
					stripeSessionId: "cs_expired",
					stripePriceId: "price_e",
					createdAt: now,
				},
				{
					userId: user.id,
					status: "PAID",
					productLabel: "Ancienne",
					amountCents: 4000,
					stripeSessionId: "cs_old",
					stripePriceId: "price_f",
					paidAt: old,
					createdAt: old,
				},
				{
					userId: user.id,
					status: "PARTIALLY_REFUNDED",
					productLabel: "Fenêtre précédente",
					amountCents: 400,
					refundedAmountCents: 100,
					stripeSessionId: "cs_prev",
					stripePriceId: "price_g",
					paidAt: new Date("2026-09-28T12:00:00.000Z"),
					createdAt: new Date("2026-09-28T12:00:00.000Z"),
				},
			],
		});

		const stats = await adminDashboardService.getSalesStats("7d", now);
		expect(stats).toEqual({
			ready: true,
			revenueCents: 1600,
			ordersCount: 3,
			refundedCents: 700,
			revenueCentsDelta: 1300,
			ordersCountDelta: 2,
			refundedCentsDelta: 600,
		});

		const all = await adminDashboardService.getSalesStats("all", now);
		expect(all.revenueCentsDelta).toBeNull();
		expect(all.ordersCountDelta).toBeNull();
		expect(all.refundedCentsDelta).toBeNull();
		expect(all.revenueCents).toBe(5900);
		expect(all.ordersCount).toBe(5);
		expect(all.refundedCents).toBe(800);
	});

	it("liste filtrée par statut et email, hors période exclue", async () => {
		const user = await createTestUser();
		const unique = `order-search-${Date.now()}`;
		await prismaTest.user.update({
			where: { id: user.id },
			data: { email: `${unique}@test.com` },
		});
		const other = await createTestUser();
		const now = new Date();
		const old = new Date("2026-01-01T00:00:00.000Z");

		await prismaTest.order.createMany({
			data: [
				{
					userId: user.id,
					status: "PAID",
					productLabel: "Récent",
					amountCents: 499,
					stripeSessionId: "cs_recent",
					stripePaymentIntentId: "pi_recent",
					stripePriceId: "price_recent",
					paidAt: now,
					createdAt: now,
				},
				{
					userId: user.id,
					status: "PENDING",
					productLabel: "Ouvert",
					amountCents: 499,
					stripeSessionId: "cs_open",
					stripePriceId: "price_open",
					createdAt: now,
				},
				{
					userId: other.id,
					status: "PAID",
					productLabel: "Autre",
					amountCents: 499,
					stripeSessionId: "cs_other",
					stripePriceId: "price_other",
					paidAt: now,
					createdAt: now,
				},
				{
					userId: user.id,
					status: "PAID",
					productLabel: "Vieux",
					amountCents: 499,
					stripeSessionId: "cs_old_list",
					stripePriceId: "price_old",
					paidAt: old,
					createdAt: old,
				},
			],
		});

		const previousKey = process.env.STRIPE_SECRET_KEY;
		process.env.STRIPE_SECRET_KEY = "sk_test_dummy";

		const paid = await adminOrderService.listOrders({
			period: "all",
			status: "PAID",
			search: unique,
		});
		expect(paid.items.map((item) => item.stripeSessionId).sort()).toEqual([
			"cs_old_list",
			"cs_recent",
		]);
		expect(
			paid.items.find((item) => item.stripeSessionId === "cs_recent")?.stripeDashboardUrl,
		).toBe("https://dashboard.stripe.com/test/payments/pi_recent");
		expect(paid.items.every((item) => item.userEmail === `${unique}@test.com`)).toBe(true);

		const recent = await adminOrderService.listOrders({ period: "7d", search: unique });
		expect(recent.items.map((item) => item.stripeSessionId).sort()).toEqual([
			"cs_open",
			"cs_recent",
		]);

		if (previousKey === undefined) delete process.env.STRIPE_SECRET_KEY;
		else process.env.STRIPE_SECRET_KEY = previousKey;
	});

	it("construit le lien live hors clé de test", () => {
		const previousKey = process.env.STRIPE_SECRET_KEY;
		process.env.STRIPE_SECRET_KEY = "sk_live_dummy";
		expect(stripePaymentDashboardUrl("pi_live")).toBe(
			"https://dashboard.stripe.com/payments/pi_live",
		);
		expect(stripePaymentDashboardUrl(null)).toBeNull();
		if (previousKey === undefined) delete process.env.STRIPE_SECRET_KEY;
		else process.env.STRIPE_SECRET_KEY = previousKey;
	});
});
