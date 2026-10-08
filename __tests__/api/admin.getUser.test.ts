import { describe, expect, it } from "vitest";
import { prismaTest } from "../../lib/prismaTest";
import { createTestTemplate } from "../utils/create-test-template";
import { createTestUser } from "../utils/create-test-user";
import { createTestCaller, createTestSession } from "./helpers/create-test-caller";

describe("admin.getUser", () => {
	it("rejects non-admin", async () => {
		const user = await createTestUser();
		const caller = await createTestCaller(createTestSession(user));
		await expect(caller.admin.getUser({ id: user.id })).rejects.toMatchObject({
			code: "FORBIDDEN",
		});
	});

	it("returns detail for ADMIN", async () => {
		const user = await createTestUser();
		const caller = await createTestCaller(
			createTestSession({
				id: user.id,
				email: user.email,
				role: "ADMIN",
			}),
		);

		const detail = await caller.admin.getUser({ id: user.id });
		expect(detail.id).toBe(user.id);
		expect(detail.email).toBe(user.email);
		expect(detail.cvs).toEqual([]);
		expect(detail.recentDownloads).toEqual([]);
		expect(detail.recentAiEvents).toEqual([]);
		expect(detail.purchaseHistory).toEqual([]);
		expect(detail.recentCreditOrders).toEqual([]);
		expect(detail.downloadCount).toBe(0);
	});

	it("returns NOT_FOUND for unknown id", async () => {
		const user = await createTestUser();
		const caller = await createTestCaller(
			createTestSession({
				id: user.id,
				email: user.email,
				role: "ADMIN",
			}),
		);

		await expect(caller.admin.getUser({ id: "unknown-user-id" })).rejects.toMatchObject({
			code: "NOT_FOUND",
		});
	});

	it("includes unlocked templates and download grants in purchaseHistory", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		await prismaTest.unlockedTemplate.create({
			data: { userId: user.id, templateId: template.id },
		});
		await prismaTest.downloadGrant.create({
			data: {
				userId: user.id,
				reason: "PROFILE_CREATED",
				amount: 1,
			},
		});

		const caller = await createTestCaller(
			createTestSession({
				id: user.id,
				email: user.email,
				role: "ADMIN",
			}),
		);

		const detail = await caller.admin.getUser({ id: user.id });
		expect(detail.purchaseHistory).toHaveLength(2);
		expect(
			detail.purchaseHistory.some((p) => p.kind === "TEMPLATE" && p.label === template.name),
		).toBe(true);
		expect(
			detail.purchaseHistory.some(
				(p) => p.kind === "FREE_GRANT" && p.label.includes("profil") && p.amount === 1,
			),
		).toBe(true);
	});

	it("includes the user's recent credit orders only", async () => {
		const user = await createTestUser();
		const other = await createTestUser();
		await prismaTest.order.create({
			data: {
				userId: user.id,
				status: "PAID",
				productLabel: "Pack 3",
				amountCents: 499,
				downloadCredits: 3,
				freeDownloads: 1,
				stripeSessionId: "cs_user_pack",
				stripePriceId: "price_user",
				paidAt: new Date(),
			},
		});
		await prismaTest.order.create({
			data: {
				userId: other.id,
				status: "PAID",
				productLabel: "Autre",
				amountCents: 999,
				stripeSessionId: "cs_other_pack",
				stripePriceId: "price_other",
				paidAt: new Date(),
			},
		});

		const caller = await createTestCaller(
			createTestSession({
				id: user.id,
				email: user.email,
				role: "ADMIN",
			}),
		);

		const detail = await caller.admin.getUser({ id: user.id });
		expect(detail.recentCreditOrders).toHaveLength(1);
		expect(detail.recentCreditOrders[0]).toMatchObject({
			productLabel: "Pack 3",
			amountCents: 499,
			status: "PAID",
			downloadCredits: 3,
			freeDownloads: 1,
		});
	});
});
