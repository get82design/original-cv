import { beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { adminCvSlotOfferService } from "../../../src/services/admin/adminCvSlotOfferService";
import { cvSlotCreditService } from "../../../src/services/billing/cvSlotCreditService";
import { userService } from "../../../src/services/user/userService";
import { ValidationError } from "../../../src/services/errors";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

async function setOffer(costPaidCredits: number | null, costFreeCredits: number | null) {
	await adminCvSlotOfferService.updateOffer({
		priceCents: null,
		stripePriceId: null,
		costPaidCredits,
		costFreeCredits,
	});
}

async function giveCredits(userId: string, downloadCredits: number, free: number) {
	await prismaTest.user.update({
		where: { id: userId },
		data: { downloadCredits, freeDownloadsRemaining: free },
	});
}

describe("cvSlotCreditService", () => {
	beforeEach(() => {
		vi.stubEnv("STRIPE_CV_SLOT_PRICE_ID", "");
		vi.stubEnv("CV_SLOT_PRICE_CENTS", "");
	});

	it("getOptions reflète les coûts et les soldes", async () => {
		await setOffer(3, 6);
		const user = await createTestUser();
		await giveCredits(user.id, 3, 5);

		expect(await cvSlotCreditService.getOptions(user.id)).toEqual({
			costPaidCredits: 3,
			costFreeCredits: 6,
			canPayPaid: true,
			canPayFree: false,
		});
	});

	it("getOptions : option non proposée = jamais payable", async () => {
		await setOffer(null, null);
		const user = await createTestUser();
		await giveCredits(user.id, 100, 100);

		expect(await cvSlotCreditService.getOptions(user.id)).toEqual({
			costPaidCredits: null,
			costFreeCredits: null,
			canPayPaid: false,
			canPayFree: false,
		});
	});

	it("buyWithCredits paid débite les crédits payants et ajoute 1 emplacement", async () => {
		await setOffer(3, 6);
		const user = await createTestUser();
		await giveCredits(user.id, 4, 10);

		const res = await cvSlotCreditService.buyWithCredits(user.id, "paid");

		expect(res).toEqual({ creditsSpent: 3, extraStorageSlots: 1 });
		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after).toMatchObject({
			downloadCredits: 1,
			freeDownloadsRemaining: 10,
			extraStorageSlots: 1,
		});
		const spends = await prismaTest.creditSpend.findMany({ where: { userId: user.id } });
		expect(spends).toHaveLength(1);
		expect(spends[0]).toMatchObject({
			kind: "CV_SLOT",
			method: "PAID",
			creditsSpent: 3,
			label: "Emplacement CV",
		});
	});

	it("buyWithCredits free débite les crédits gratuits", async () => {
		await setOffer(3, 6);
		const user = await createTestUser();
		await giveCredits(user.id, 4, 10);

		await cvSlotCreditService.buyWithCredits(user.id, "free");

		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after).toMatchObject({
			downloadCredits: 4,
			freeDownloadsRemaining: 4,
			extraStorageSlots: 1,
		});
	});

	it("buyWithCredits refuse si le solde est insuffisant, sans rien changer", async () => {
		await setOffer(3, 6);
		const user = await createTestUser();
		await giveCredits(user.id, 2, 5);

		await expect(cvSlotCreditService.buyWithCredits(user.id, "paid")).rejects.toBeInstanceOf(
			ValidationError,
		);
		await expect(cvSlotCreditService.buyWithCredits(user.id, "free")).rejects.toBeInstanceOf(
			ValidationError,
		);
		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after).toMatchObject({
			downloadCredits: 2,
			freeDownloadsRemaining: 5,
			extraStorageSlots: 0,
		});
		expect(await prismaTest.creditSpend.count()).toBe(0);
	});

	it("buyWithCredits refuse une option non proposée", async () => {
		await setOffer(3, null);
		const user = await createTestUser();
		await giveCredits(user.id, 10, 10);

		await expect(cvSlotCreditService.buyWithCredits(user.id, "free")).rejects.toMatchObject({
			message: "L'achat d'emplacement en crédits gratuits n'est pas proposé",
		});
		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after?.freeDownloadsRemaining).toBe(10);
	});

	it("deux achats simultanés ne passent pas sous 0", async () => {
		await setOffer(3, null);
		const user = await createTestUser();
		await giveCredits(user.id, 3, 0);

		const results = await Promise.allSettled([
			cvSlotCreditService.buyWithCredits(user.id, "paid"),
			cvSlotCreditService.buyWithCredits(user.id, "paid"),
		]);

		expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
		const after = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(after).toMatchObject({ downloadCredits: 0, extraStorageSlots: 1 });
	});

	it("getCvQuota renvoie CV utilisés / limite (base + emplacements)", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		expect(await userService.getCvQuota(user.id)).toEqual({ used: 0, limit: 1 });

		await prismaTest.cV.create({
			data: { userId: user.id, templateId: template.id, title: "CV 1" },
		});
		await prismaTest.user.update({ where: { id: user.id }, data: { extraStorageSlots: 2 } });
		expect(await userService.getCvQuota(user.id)).toEqual({ used: 1, limit: 3 });
	});

	it("l'emplacement acheté en crédits permet de créer un CV de plus", async () => {
		await setOffer(1, null);
		const user = await createTestUser();
		const template = await createTestTemplate();
		await prismaTest.cV.create({
			data: { userId: user.id, templateId: template.id, title: "CV 1" },
		});
		await giveCredits(user.id, 1, 0);
		expect(await userService.canCreateCv(user.id)).toBe(false);

		await cvSlotCreditService.buyWithCredits(user.id, "paid");

		expect(await userService.canCreateCv(user.id)).toBe(true);
	});
});
