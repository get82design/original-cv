import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Prisma } from "../../../generated/prisma/client";
import { prismaTest } from "../../../lib/prismaTest";
import { WithdrawalService } from "../../../src/services/billing/withdrawalService";
import { RateLimiter } from "../../../src/services/commons/rateLimit";
import {
	type SubmitWithdrawalInput,
	submitWithdrawalSchema,
} from "../../../src/services/schemas/withdrawal.schema";
import { parisIsoDay } from "../../../src/utils/withdrawal";
import { createTestUser } from "../../utils/create-test-user";

let n = 0;

function createOrder(data: Partial<Prisma.OrderUncheckedCreateInput> = {}) {
	n += 1;
	return prismaTest.order.create({
		data: {
			status: "PAID",
			kind: "CREDIT_PACK",
			productLabel: "Pack 10",
			amountCents: 1000,
			stripeSessionId: `cs_withdrawal_${n}`,
			stripePriceId: "price_w",
			paidAt: new Date(),
			...data,
		},
	});
}

function declaration(over: Partial<SubmitWithdrawalInput> = {}): SubmitWithdrawalInput {
	return {
		idempotencyKey: randomUUID(),
		firstName: "Ada",
		lastName: "Lovelace",
		email: "ada@test.local",
		product: "CREDIT_PACK",
		purchaseDate: parisIsoDay(new Date()),
		...over,
	};
}

describe("withdrawalService", () => {
	const mailer = vi.fn();
	let service: WithdrawalService;

	beforeEach(() => {
		mailer.mockReset().mockResolvedValue(true);
		service = new WithdrawalService(mailer, new RateLimiter(100, 60_000));
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("enregistrement", () => {
		it("enregistre la déclaration d'un visiteur même sans commande retrouvée", async () => {
			const before = Date.now();
			const res = await service.submit(declaration(), { clientKey: "ip" });

			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: res.reference },
			});
			expect(row).toMatchObject({
				firstName: "Ada",
				lastName: "Lovelace",
				email: "ada@test.local",
				productLabel: "Pack de crédits",
				status: "PENDING",
				receiptStatus: "SENT",
				orderId: null,
				userId: null,
			});
			expect(row.createdAt.getTime()).toBeGreaterThanOrEqual(before - 1000);
			expect(res.receivedAt).toEqual(row.createdAt);
		});

		it("l'accusé reprend la déclaration, la date de réception et le numéro", async () => {
			const input = declaration({ purchaseReference: "ma-ref" });
			const res = await service.submit(input, { clientKey: "ip" });

			expect(mailer).toHaveBeenCalledExactlyOnceWith({
				to: "ada@test.local",
				reference: res.reference,
				firstName: "Ada",
				lastName: "Lovelace",
				productLabel: "Pack de crédits",
				purchaseDate: input.purchaseDate,
				purchaseReference: "ma-ref",
				receivedAt: res.receivedAt,
			});
		});

		it("ne rembourse rien et ne touche ni la commande ni les crédits", async () => {
			const user = await createTestUser();
			await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 10 } });
			const order = await createOrder({ userId: user.id, downloadCredits: 10 });

			await service.submit(declaration({ orderId: order.id }), {
				userId: user.id,
				clientKey: "ip",
			});

			const after = await prismaTest.order.findUniqueOrThrow({ where: { id: order.id } });
			expect(after).toMatchObject({ status: "PAID", refundedAmountCents: 0 });
			const u = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
			expect(u.downloadCredits).toBe(10);
		});

		it("session d'un compte déjà purgé : enregistrée sans compte", async () => {
			const res = await service.submit(declaration(), { userId: "purge", clientKey: "ip" });
			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: res.reference },
			});
			expect(row.userId).toBeNull();
		});
	});

	describe("ownership", () => {
		it("lie la commande choisie par son propriétaire, avec le libellé du serveur", async () => {
			const user = await createTestUser();
			const order = await createOrder({ userId: user.id });
			const res = await service.submit(
				declaration({ orderId: order.id, product: undefined, purchaseDate: undefined } as never),
				{ userId: user.id, clientKey: "ip" },
			);
			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: res.reference },
			});
			expect(row).toMatchObject({
				orderId: order.id,
				userId: user.id,
				productLabel: "Pack 10",
				purchaseDate: parisIsoDay(order.paidAt as Date),
			});
		});

		it("commande d'un autre utilisateur : demande gardée, jamais liée ni décrite", async () => {
			const owner = await createTestUser();
			const user = await createTestUser();
			const order = await createOrder({ userId: owner.id, productLabel: "Pack secret" });

			const res = await service.submit(declaration({ orderId: order.id, email: owner.email }), {
				userId: user.id,
				clientKey: "ip",
			});

			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: res.reference },
			});
			expect(row.orderId).toBeNull();
			expect(row.productLabel).toBe("Pack de crédits");
			expect(JSON.stringify(mailer.mock.calls)).not.toContain("Pack secret");
		});

		it("listMyOrders ne renvoie que les achats payés récents du compte", async () => {
			const user = await createTestUser();
			const other = await createTestUser();
			const mine = await createOrder({ userId: user.id });
			await createOrder({ userId: other.id });
			await createOrder({ userId: user.id, status: "PENDING", paidAt: null });
			await createOrder({ userId: user.id, status: "REFUNDED" });
			await createOrder({ userId: user.id, paidAt: new Date(Date.now() - 40 * 86_400_000) });

			const orders = await service.listMyOrders(user.id);
			expect(orders.map((o) => o.id)).toEqual([mine.id]);
		});
	});

	describe("non-divulgation au visiteur", () => {
		it("réponse et accusé de même forme, que la commande existe ou non", async () => {
			const order = await createOrder({
				kind: "GUEST_PDF",
				customerEmail: "Ada@test.local",
				productLabel: "Impression CV — Kyoto",
			});
			const input = { product: "GUEST_PDF" as const };
			const found = await service.submit(declaration(input), { clientKey: "ip" });
			const missing = await service.submit(declaration({ ...input, email: "inconnu@test.local" }), {
				clientKey: "ip",
			});

			expect(Object.keys(found)).toEqual(Object.keys(missing));
			expect(found.receiptStatus).toBe(missing.receiptStatus);
			const [a, b] = mailer.mock.calls.map(([mail]) => mail);
			expect(a.productLabel).toBe(b.productLabel);
			expect(JSON.stringify(a)).not.toContain("Kyoto");
			// Le rapprochement reste interne, pour l'admin.
			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: found.reference },
			});
			expect(row.orderId).toBe(order.id);
		});

		it("un visiteur ne lie pas une commande dont l'email diffère, même avec sa référence", async () => {
			const order = await createOrder({ customerEmail: "victime@test.local" });
			const res = await service.submit(declaration({ purchaseReference: order.id }), {
				clientKey: "ip",
			});
			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: res.reference },
			});
			expect(row.orderId).toBeNull();
		});

		it("les jokers SQL dans l'email ne rapprochent aucune commande", async () => {
			await createOrder({ customerEmail: "adaXb@test.local" });
			const res = await service.submit(declaration({ email: "ada_b@test.local" }), {
				clientKey: "ip",
			});
			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: res.reference },
			});
			expect(row.orderId).toBeNull();
		});

		it("plusieurs commandes possibles : aucune n'est liée au hasard", async () => {
			await createOrder({ customerEmail: "ada@test.local" });
			await createOrder({ customerEmail: "ada@test.local" });
			const res = await service.submit(declaration(), { clientKey: "ip" });
			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: res.reference },
			});
			expect(row.orderId).toBeNull();
		});
	});

	describe("idempotence", () => {
		it("double envoi simultané : une demande, un accusé, même numéro", async () => {
			const input = declaration();
			const [a, b] = await Promise.all([
				service.submit(input, { clientKey: "ip" }),
				service.submit(input, { clientKey: "ip" }),
			]);
			expect(a.reference).toBe(b.reference);
			expect(await prismaTest.withdrawalRequest.count()).toBe(1);
			expect(mailer).toHaveBeenCalledTimes(1);
		});

		it("même clé avec un autre contenu : refus, rien n'est écrasé", async () => {
			const input = declaration();
			const first = await service.submit(input, { clientKey: "ip" });
			await expect(
				service.submit({ ...input, email: "autre@test.local" }, { clientKey: "ip" }),
			).rejects.toMatchObject({ code: "WITHDRAWAL_KEY_REUSED" });
			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: first.reference },
			});
			expect(row.email).toBe("ada@test.local");
		});

		it("connecté, même commande depuis une page rechargée : même demande", async () => {
			const user = await createTestUser();
			const order = await createOrder({ userId: user.id });
			const actor = { userId: user.id, clientKey: "ip" };
			const a = await service.submit(declaration({ orderId: order.id }), actor);
			const b = await service.submit(declaration({ orderId: order.id }), actor);
			expect(b.reference).toBe(a.reference);
			expect(mailer).toHaveBeenCalledTimes(1);
		});
	});

	describe("échec d'email", () => {
		it("la demande reste enregistrée et la réponse dit que l'accusé n'est pas parti", async () => {
			mailer.mockRejectedValue(new Error("EMAIL_SEND_FAILED"));
			const res = await service.submit(declaration(), { clientKey: "ip" });
			expect(res.receiptStatus).toBe("FAILED");
			const row = await prismaTest.withdrawalRequest.findUniqueOrThrow({
				where: { id: res.reference },
			});
			expect(row).toMatchObject({
				status: "PENDING",
				receiptStatus: "FAILED",
				receiptSentAt: null,
			});
		});

		it("email non configuré (rien n'est parti) : jamais annoncé comme envoyé", async () => {
			mailer.mockResolvedValue(false);
			const res = await service.submit(declaration(), { clientKey: "ip" });
			expect(res.receiptStatus).toBe("FAILED");
		});

		it("renvoyer la même demande retente l'accusé sans créer de doublon", async () => {
			mailer.mockResolvedValueOnce(false);
			const input = declaration();
			const a = await service.submit(input, { clientKey: "ip" });
			const b = await service.submit(input, { clientKey: "ip" });
			expect(b).toEqual({ ...a, receiptStatus: "SENT" });
			expect(await prismaTest.withdrawalRequest.count()).toBe(1);
			expect(mailer).toHaveBeenCalledTimes(2);
		});
	});

	it("limite les envois par IP", async () => {
		const limited = new WithdrawalService(mailer, new RateLimiter(1, 60_000));
		await limited.submit(declaration(), { clientKey: "1.2.3.4" });
		await expect(limited.submit(declaration(), { clientKey: "1.2.3.4" })).rejects.toMatchObject({
			code: "TOO_MANY_REQUESTS",
		});
		await expect(limited.submit(declaration(), { clientKey: "5.6.7.8" })).resolves.toBeTruthy();
	});
});

describe("submitWithdrawalSchema", () => {
	const base = { ...declaration(), product: undefined, purchaseDate: undefined };

	it("exige une commande, une référence, ou le produit et la date", () => {
		expect(submitWithdrawalSchema.safeParse(base).success).toBe(false);
		expect(submitWithdrawalSchema.safeParse({ ...base, product: "CV_SLOT" }).success).toBe(false);
		expect(submitWithdrawalSchema.safeParse({ ...base, purchaseReference: "r" }).success).toBe(
			true,
		);
		expect(submitWithdrawalSchema.safeParse({ ...base, orderId: "o" }).success).toBe(true);
		expect(submitWithdrawalSchema.safeParse(declaration()).success).toBe(true);
	});

	it("refuse un nom vide, un email invalide et une date impossible", () => {
		for (const bad of [
			{ lastName: "  " },
			{ email: "pas-un-mail" },
			{ purchaseDate: "2026-02-30" },
		]) {
			expect(submitWithdrawalSchema.safeParse({ ...declaration(), ...bad }).success).toBe(false);
		}
	});
});
