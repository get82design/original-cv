import { describe, expect, it } from "vitest";
import { createTestUser } from "../utils/create-test-user";
import { createTestCaller, createTestSession } from "./helpers/create-test-caller";

describe("dashboardRouter", () => {
	it("summary renvoie UNAUTHORIZED sans session", async () => {
		const caller = await createTestCaller();

		await expect(caller.dashboard.summary()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
	});

	it("summary renvoie la vue d'ensemble de l'utilisateur connecté", async () => {
		const user = await createTestUser();
		const caller = await createTestCaller(createTestSession(user));

		const summary = await caller.dashboard.summary();

		expect(summary.nextAction).toBe("CREATE_PROFILE");
		expect(summary.cvQuota.used).toBe(0);
		expect(summary.activity).toEqual([]);
	});
});
