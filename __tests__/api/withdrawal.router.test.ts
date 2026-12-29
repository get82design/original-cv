import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../../lib/prisma";
import { appRouter } from "../../server/api/root";
import { withdrawalService } from "../../src/services/billing/withdrawalService";
import { createTestCaller, createTestSession } from "./helpers/create-test-caller";

const input = {
	idempotencyKey: randomUUID(),
	firstName: "Ada",
	lastName: "Lovelace",
	email: "ada@test.local",
	purchaseReference: "ref",
};
const session = createTestSession({ id: "user-1", email: "u1@test.local" });

describe("withdrawalRouter", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("submit est public et transmet l'IP pour le rate-limit", async () => {
		const spy = vi.spyOn(withdrawalService, "submit").mockResolvedValue({} as never);
		await appRouter
			.createCaller({ prisma, session: null, clientIp: "203.0.113.7" })
			.withdrawal.submit(input);
		expect(spy).toHaveBeenCalledWith(input, { userId: undefined, clientKey: "203.0.113.7" });
	});

	it("submit prend l'utilisateur de la session, jamais celui du client", async () => {
		const spy = vi.spyOn(withdrawalService, "submit").mockResolvedValue({} as never);
		const caller = await createTestCaller(session);
		await caller.withdrawal.submit({ ...input, userId: "autre" } as never);
		expect(spy).toHaveBeenCalledWith(input, { userId: "user-1", clientKey: "unknown" });
	});

	it("listMyOrders exige une session", async () => {
		await expect((await createTestCaller()).withdrawal.listMyOrders()).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
	});

	it("les procédures admin sont refusées à un utilisateur simple", async () => {
		const caller = await createTestCaller(session);
		await expect(caller.admin.listWithdrawals({})).rejects.toMatchObject({ code: "FORBIDDEN" });
		await expect(
			caller.admin.updateWithdrawalStatus({ id: "x", status: "PROCESSED" }),
		).rejects.toMatchObject({ code: "FORBIDDEN" });
	});
});
