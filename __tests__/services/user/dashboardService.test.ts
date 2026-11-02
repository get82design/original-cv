import { beforeEach, describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { NotFoundError } from "../../../src/services/errors";
import {
	DASHBOARD_ACTIVITY_LIMIT,
	dashboardService,
} from "../../../src/services/user/dashboardService";
import { createCV, createUserAndTemplate } from "../../utils/create-test-cv-full-flow";
import { createTestProfile } from "../../utils/create-test-profile";
import { createTestUser } from "../../utils/create-test-user";

describe("dashboardService.getSummary", () => {
	let userId: string;
	let templateId: string;

	beforeEach(async () => {
		const { user, template } = await createUserAndTemplate(`dashboard-${Date.now()}@test.com`);
		userId = user.id;
		templateId = template.id;
	});

	it("utilisateur inconnu → NotFoundError", async () => {
		await expect(dashboardService.getSummary("inconnu")).rejects.toBeInstanceOf(NotFoundError);
	});

	it("compte neuf sans profil : soldes, quota, prochaine action « créer le profil »", async () => {
		const summary = await dashboardService.getSummary(userId);

		expect(summary.profile).toEqual({ exists: false, completeness: null });
		expect(summary.cvQuota).toEqual({ used: 0, limit: 1 });
		expect(summary.credits).toEqual({ paid: 0, free: 0 });
		expect(summary.nextAction).toBe("CREATE_PROFILE");
		expect(summary.activity).toEqual([]);
	});

	it("profil rempli à moitié : complétude calculée depuis la base", async () => {
		const profile = await createTestProfile(userId, "Ada", "Lovelace", "0600000000");
		await prismaTest.description.create({
			data: { profileId: profile.id, description: "Mathématicienne" },
		});
		await prismaTest.language.create({
			data: { profileId: profile.id, name: "Français", level: "Expert", order: 0 },
		});

		const summary = await dashboardService.getSummary(userId);

		expect(summary.firstName).toBe("Ada");
		expect(summary.profile.exists).toBe(true);
		expect(summary.profile.completeness).toMatchObject({
			percent: 50,
			filled: 3,
			missing: ["Expériences", "Formation", "Compétences"],
		});
		expect(summary.nextAction).toBe("COMPLETE_PROFILE");
	});

	it("limite de CV = base + emplacements achetés", async () => {
		await prismaTest.user.update({
			where: { id: userId },
			data: { extraStorageSlots: 2, downloadCredits: 5, freeDownloadsRemaining: 3 },
		});
		await createCV(userId, templateId);

		const summary = await dashboardService.getSummary(userId);

		expect(summary.cvQuota).toEqual({ used: 1, limit: 3 });
		expect(summary.credits).toEqual({ paid: 5, free: 3 });
	});

	it("fil d'activité : fusionne téléchargements, IA et achats, plus récent d'abord", async () => {
		const cv = await createCV(userId, templateId, "Mon CV");
		await prismaTest.downloadEvent.create({
			data: {
				userId,
				cvId: cv.id,
				variant: "WITHOUT_LOGO",
				createdAt: new Date("2026-03-01"),
			},
		});
		await prismaTest.aiResult.create({
			data: {
				userId,
				cvId: cv.id,
				feature: "REVIEW_CV",
				title: "Relecture générale",
				payload: {},
				createdAt: new Date("2026-02-01"),
			},
		});
		await prismaTest.order.create({
			data: {
				userId,
				status: "PAID",
				kind: "CREDIT_PACK",
				productLabel: "Pack 5 crédits",
				amountCents: 500,
				stripeSessionId: `cs_${Date.now()}`,
				stripePriceId: "price_test",
				paidAt: new Date("2026-04-01"),
				createdAt: new Date("2026-04-01"),
			},
		});
		await prismaTest.creditSpend.create({
			data: {
				userId,
				kind: "CV_SLOT",
				method: "PAID",
				creditsSpent: 2,
				label: "Emplacement CV",
				createdAt: new Date("2026-01-01"),
			},
		});

		const { activity, nextAction } = await dashboardService.getSummary(userId);

		expect(activity.map((a) => [a.type, a.label])).toEqual([
			["PURCHASE", "Pack 5 crédits"],
			["DOWNLOAD", "PDF téléchargé (sans logo)"],
			["AI", "Relecture générale"],
			["PURCHASE", "Emplacement CV"],
		]);
		expect(activity[1]).toMatchObject({ cvId: cv.id, cvTitle: "Mon CV" });
		expect(nextAction).not.toBe("DOWNLOAD_CV");
	});

	it("ignore les commandes non payées (PENDING / EXPIRED)", async () => {
		await prismaTest.order.create({
			data: {
				userId,
				status: "PENDING",
				kind: "CREDIT_PACK",
				productLabel: "Pack en attente",
				amountCents: 500,
				stripeSessionId: `cs_pending_${Date.now()}`,
				stripePriceId: "price_test",
			},
		});

		const { activity } = await dashboardService.getSummary(userId);

		expect(activity).toEqual([]);
	});

	it("plafonne le fil à DASHBOARD_ACTIVITY_LIMIT éléments", async () => {
		const cv = await createCV(userId, templateId);
		await prismaTest.downloadEvent.createMany({
			data: Array.from({ length: DASHBOARD_ACTIVITY_LIMIT + 3 }, (_, i) => ({
				userId,
				cvId: cv.id,
				variant: "WITH_LOGO" as const,
				createdAt: new Date(2026, 0, i + 1),
			})),
		});

		const { activity } = await dashboardService.getSummary(userId);

		expect(activity).toHaveLength(DASHBOARD_ACTIVITY_LIMIT);
	});

	it("n'expose jamais l'activité d'un autre utilisateur", async () => {
		const other = await createTestUser();
		const otherCv = await createCV(other.id, templateId, "CV de l'autre");
		await prismaTest.downloadEvent.create({
			data: { userId: other.id, cvId: otherCv.id, variant: "WITH_LOGO" },
		});

		const { activity } = await dashboardService.getSummary(userId);

		expect(activity).toEqual([]);
	});
});
