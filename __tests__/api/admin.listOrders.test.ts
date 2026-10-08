import { describe, expect, it } from "vitest";
import { prismaTest } from "../../lib/prismaTest";
import { createTestUser } from "../utils/create-test-user";
import { createTestCaller, createTestSession } from "./helpers/create-test-caller";

describe("admin.listOrders", () => {
	it("rejects non-admin", async () => {
		const user = await createTestUser();
		const caller = await createTestCaller(createTestSession(user));
		await expect(caller.admin.listOrders({ period: "7d" })).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
	});

	it("lists orders for ADMIN", async () => {
		const user = await createTestUser();
		const admin = await createTestUser();
		await prismaTest.order.create({
			data: {
				userId: user.id,
				status: "PAID",
				productLabel: "Pack admin",
				amountCents: 499,
				stripeSessionId: "cs_admin_list",
				stripePriceId: "price_admin",
				paidAt: new Date(),
			},
		});

		const caller = await createTestCaller(
			createTestSession({
				id: admin.id,
				email: admin.email,
				role: "ADMIN",
			}),
		);

		const result = await caller.admin.listOrders({ period: "all" });
		const hit = result.items.find((item) => item.stripeSessionId === "cs_admin_list");
		expect(hit).toMatchObject({
			productLabel: "Pack admin",
			amountCents: 499,
			status: "PAID",
			userEmail: user.email,
		});
	});
});
