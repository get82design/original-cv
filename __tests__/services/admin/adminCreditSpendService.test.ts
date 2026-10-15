import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { adminCreditSpendService } from "../../../src/services/admin/adminCreditSpendService";
import { createTestUser } from "../../utils/create-test-user";

const DAY = 24 * 60 * 60 * 1000;

async function seed() {
	const alice = await prismaTest.user.create({
		data: { name: "Alice", email: "alice@spend.test", password: "x" },
	});
	const bob = await prismaTest.user.create({
		data: { name: "Bob", email: "bob@spend.test", password: "x" },
	});
	const now = Date.now();
	await prismaTest.creditSpend.createMany({
		data: [
			{
				userId: alice.id,
				kind: "CV_SLOT",
				method: "PAID",
				creditsSpent: 3,
				label: "Emplacement CV",
				createdAt: new Date(now - 1 * DAY),
			},
			{
				userId: alice.id,
				kind: "CV_SLOT",
				method: "FREE",
				creditsSpent: 6,
				label: "Emplacement CV",
				createdAt: new Date(now - 2 * DAY),
			},
			{
				userId: bob.id,
				kind: "TEMPLATE_UNLOCK",
				method: "PAID",
				creditsSpent: 4,
				label: "Valencia",
				createdAt: new Date(now - 3 * DAY),
			},
			{
				userId: bob.id,
				kind: "TEMPLATE_UNLOCK",
				method: "PAID",
				creditsSpent: 5,
				label: "Seville",
				createdAt: new Date(now - 100 * DAY),
			},
		],
	});
	return { alice, bob };
}

describe("adminCreditSpendService.listSpends", () => {
	it("liste du plus récent au plus ancien avec l'email, et agrège par type", async () => {
		await seed();
		const res = await adminCreditSpendService.listSpends({ period: "30d" });

		expect(res.total).toBe(3);
		expect(res.items.map((i) => i.label)).toEqual(["Emplacement CV", "Emplacement CV", "Valencia"]);
		expect(res.items[0]).toMatchObject({ userEmail: "alice@spend.test", method: "PAID" });
		expect(res.breakdown).toEqual([
			{ kind: "CV_SLOT", count: 2, paidCredits: 3, freeCredits: 6 },
			{ kind: "TEMPLATE_UNLOCK", count: 1, paidCredits: 4, freeCredits: 0 },
		]);
	});

	it("« toujours » remonte aussi les anciens achats", async () => {
		await seed();
		const res = await adminCreditSpendService.listSpends({ period: "all" });
		expect(res.total).toBe(4);
	});

	it("filtre par type, solde débité et email", async () => {
		await seed();
		expect(
			(await adminCreditSpendService.listSpends({ period: "all", kind: "CV_SLOT" })).total,
		).toBe(2);
		expect(
			(await adminCreditSpendService.listSpends({ period: "all", method: "FREE" })).total,
		).toBe(1);
		const bob = await adminCreditSpendService.listSpends({ period: "all", search: "BOB@" });
		expect(bob.total).toBe(2);
		expect(bob.breakdown).toEqual([
			{ kind: "TEMPLATE_UNLOCK", count: 2, paidCredits: 9, freeCredits: 0 },
		]);
	});

	it("pagine", async () => {
		await seed();
		const res = await adminCreditSpendService.listSpends({ period: "all", page: 2, pageSize: 3 });
		expect(res.total).toBe(4);
		expect(res.items).toHaveLength(1);
	});

	it("garde la ligne quand le compte est supprimé", async () => {
		const user = await createTestUser();
		await prismaTest.creditSpend.create({
			data: { userId: user.id, kind: "CV_SLOT", method: "PAID", creditsSpent: 3, label: "x" },
		});
		await prismaTest.user.delete({ where: { id: user.id } });

		const res = await adminCreditSpendService.listSpends({ period: "all" });
		expect(res.items[0]).toMatchObject({ userId: null, userEmail: null });
	});
});
