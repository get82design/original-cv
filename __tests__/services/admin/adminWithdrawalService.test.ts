import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Prisma } from "../../../generated/prisma/client";
import { prismaTest } from "../../../lib/prismaTest";
import { adminWithdrawalService } from "../../../src/services/admin/adminWithdrawalService";
import { type RefundFacts, suggestRefund } from "../../../src/services/admin/withdrawalRefund";
import { NotFoundError } from "../../../src/services/errors";
import { createTestUser } from "../../utils/create-test-user";

const DAY = 86_400_000;

const facts = (over: Partial<RefundFacts> = {}): RefundFacts => ({
	kind: "CREDIT_PACK",
	status: "PAID",
	amountCents: 1000,
	paidAt: new Date("2026-12-01T10:00:00Z"),
	requestedAt: new Date("2026-12-05T10:00:00Z"),
	packOriginals: 10,
	packMinis: 2,
	originalsBalance: 10,
	originalsSpentSince: 0,
	minisSpentSince: 0,
	balanceChangedSince: false,
	templateDownloadsSince: 0,
	guestSupplyStarted: false,
	...over,
});

const amount = (over: Partial<RefundFacts>) => suggestRefund(facts(over)).amountCents;

describe("suggestRefund", () => {
	it("pack : intégral si rien n'est utilisé, sinon au prorata des Originals restants", () => {
		expect(amount({})).toBe(1000);
		expect(amount({ originalsBalance: 14 })).toBe(1000);
		expect(amount({ originalsBalance: 7, originalsSpentSince: 3 })).toBe(700);
		expect(amount({ originalsBalance: 0, originalsSpentSince: 10 })).toBe(0);
		expect(
			amount({ amountCents: 999, packOriginals: 3, originalsBalance: 1, originalsSpentSince: 2 }),
		).toBe(333);
	});

	it("pack : aucun montant si le solde est mêlé à d'autres crédits", () => {
		expect(amount({ originalsBalance: 12, originalsSpentSince: 3 })).toBeNull();
		expect(
			amount({ originalsBalance: 7, originalsSpentSince: 3, balanceChangedSince: true }),
		).toBeNull();
		expect(amount({ originalsBalance: 4 })).toBeNull();
		expect(amount({ originalsBalance: null })).toBeNull();
	});

	it("délai : 14 jours calendaires à Paris, aucun montant au-delà", () => {
		expect(amount({ requestedAt: new Date("2026-12-15T22:30:00Z") })).toBe(1000);
		expect(amount({ requestedAt: new Date("2026-12-15T23:30:00Z") })).toBeNull();
	});

	it("commande déjà remboursée : aucun montant", () => {
		expect(amount({ status: "REFUNDED" })).toBeNull();
		expect(amount({ status: "PARTIALLY_REFUNDED" })).toBeNull();
	});

	it("modèle : intégral seulement sans téléchargement ni crédit inclus utilisé", () => {
		const template = { kind: "TEMPLATE_UNLOCK" as const, packOriginals: 2, packMinis: 0 };
		expect(amount(template)).toBe(1000);
		expect(amount({ ...template, templateDownloadsSince: 1 })).toBeNull();
		expect(amount({ ...template, originalsSpentSince: 1 })).toBeNull();
		expect(amount({ ...template, packOriginals: 0, originalsSpentSince: 1 })).toBe(1000);
	});

	it("emplacement : intégral ; PDF sans compte : seulement s'il n'a pas été fourni", () => {
		expect(amount({ kind: "CV_SLOT" })).toBe(1000);
		expect(amount({ kind: "GUEST_PDF", originalsBalance: null })).toBe(1000);
		expect(amount({ kind: "GUEST_PDF", guestSupplyStarted: true })).toBeNull();
	});
});

describe("adminWithdrawalService", () => {
	const createRequest = (data: Partial<Prisma.WithdrawalRequestUncheckedCreateInput> = {}) =>
		prismaTest.withdrawalRequest.create({
			data: {
				idempotencyKey: randomUUID(),
				firstName: "Ada",
				lastName: "Lovelace",
				email: "ada@test.local",
				productLabel: "Pack de crédits",
				...data,
			},
		});

	it("liste avec délai de remboursement à 14 jours et retard signalé", async () => {
		const late = await createRequest({ createdAt: new Date(Date.now() - 15 * DAY) });
		const recent = await createRequest();

		const { items, total } = await adminWithdrawalService.list({ status: "PENDING" });

		expect(total).toBe(2);
		expect(items.map((i) => [i.id, i.overdue])).toEqual([
			[late.id, true],
			[recent.id, false],
		]);
		expect(items[0]?.refundDeadline.getTime()).toBe(late.createdAt.getTime() + 14 * DAY);
		expect(items[0]?.suggestedRefund).toBeNull();
	});

	it("calcule le montant à partir des usages réels du compte", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 6 } });
		const paidAt = new Date(Date.now() - 2 * DAY);
		const order = await prismaTest.order.create({
			data: {
				userId: user.id,
				status: "PAID",
				productLabel: "Pack 10",
				amountCents: 1000,
				downloadCredits: 10,
				stripeSessionId: "cs_admin_withdrawal",
				stripePriceId: "price_w",
				paidAt,
			},
		});
		await prismaTest.downloadEvent.createMany({
			data: [
				{ userId: user.id, variant: "WITHOUT_LOGO" },
				{ userId: user.id, variant: "WITH_LOGO" },
				// Avant l'achat : ne compte pas.
				{ userId: user.id, variant: "WITHOUT_LOGO", createdAt: new Date(paidAt.getTime() - DAY) },
			],
		});
		await prismaTest.aiEvent.create({
			data: { userId: user.id, feature: "REVIEW_CV", paymentMethod: "PAID", creditsSpent: 2 },
		});
		await prismaTest.creditSpend.create({
			data: { userId: user.id, kind: "CV_SLOT", method: "PAID", creditsSpent: 1, label: "x" },
		});
		await createRequest({ userId: user.id, orderId: order.id });

		const { items } = await adminWithdrawalService.list({});
		expect(items[0]?.suggestedRefund?.amountCents).toBe(600);
	});

	it("change le statut sans modifier la commande, et peut revenir en arrière", async () => {
		const row = await createRequest();
		await adminWithdrawalService.updateStatus(row.id, "PROCESSED");
		const done = await prismaTest.withdrawalRequest.findUniqueOrThrow({ where: { id: row.id } });
		expect(done).toMatchObject({ status: "PROCESSED", email: "ada@test.local" });
		expect(done.processedAt).toBeInstanceOf(Date);

		await adminWithdrawalService.updateStatus(row.id, "PENDING");
		const back = await prismaTest.withdrawalRequest.findUniqueOrThrow({ where: { id: row.id } });
		expect(back).toMatchObject({ status: "PENDING", processedAt: null });
	});

	it("compte purgé : les coordonnées sont effacées à la clôture", async () => {
		const row = await createRequest({ eraseContactOnClose: true, purchaseReference: "ref" });
		await adminWithdrawalService.updateStatus(row.id, "REJECTED");
		const after = await prismaTest.withdrawalRequest.findUniqueOrThrow({ where: { id: row.id } });
		expect(after).toMatchObject({
			firstName: null,
			lastName: null,
			email: null,
			purchaseReference: null,
			productLabel: "Pack de crédits",
			status: "REJECTED",
		});
	});

	it("demande inconnue → NotFoundError", async () => {
		await expect(adminWithdrawalService.updateStatus("nope", "PROCESSED")).rejects.toBeInstanceOf(
			NotFoundError,
		);
	});
});
