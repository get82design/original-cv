import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import {
	adminDashboardService,
	previousPeriodWindow,
} from "../../../src/services/admin/adminDashboardService";
import { createCV } from "../../utils/create-test-cv-full-flow";
import { createTestProfile } from "../../utils/create-test-profile";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

describe("previousPeriodWindow", () => {
	it("returns null for all and a mirrored window otherwise", () => {
		const now = new Date("2026-09-21T12:00:00.000Z");
		expect(previousPeriodWindow("all", now)).toBeNull();

		const week = previousPeriodWindow("7d", now);
		expect(week).toEqual({
			start: new Date("2026-09-07T12:00:00.000Z"),
			end: new Date("2026-09-14T12:00:00.000Z"),
		});
	});
});

describe("adminDashboardService.getCvStats previous period", () => {
	it("returns null previous tops and deltas for all-time", async () => {
		const stats = await adminDashboardService.getCvStats("all");
		expect(stats.createdCountDelta).toBeNull();
		expect(stats.templatesUsedDelta).toBeNull();
		expect(stats.previousTopTemplates).toBeNull();
		expect(stats.previousTopColors).toBeNull();
	});

	it("builds previous tops, color shades and deltas vs prior window", async () => {
		const now = new Date("2026-09-21T12:00:00.000Z");
		const day = 24 * 60 * 60 * 1000;
		const user = await createTestUser();
		const currentTpl = await createTestTemplate();
		const previousTpl = await createTestTemplate();

		await prismaTest.color.upsert({
			where: { name: "dashboard-indigo" },
			create: {
				name: "dashboard-indigo",
				primary: "-700",
				order: 9100,
			},
			update: { primary: "-700" },
		});

		// Fenêtre courante (7j) : CV + unlock + DL + couleur
		const currentCv = await createCV(user.id, currentTpl.id, "CV current");
		await prismaTest.cV.update({
			where: { id: currentCv.id },
			data: {
				createdAt: new Date(now.getTime() - 2 * day),
				primaryColorName: "dashboard-indigo",
			},
		});
		await prismaTest.unlockedTemplate.create({
			data: {
				userId: user.id,
				templateId: currentTpl.id,
				unlockedAt: new Date(now.getTime() - 1 * day),
			},
		});
		await prismaTest.downloadEvent.create({
			data: {
				variant: "WITH_LOGO",
				userId: user.id,
				templateId: currentTpl.id,
				createdAt: new Date(now.getTime() - 1 * day),
				primaryColorName: "dashboard-indigo",
			},
		});

		// Fenêtre précédente [now-14j, now-7j)
		const previousCv = await createCV(user.id, previousTpl.id, "CV previous");
		await prismaTest.cV.update({
			where: { id: previousCv.id },
			data: {
				createdAt: new Date(now.getTime() - 10 * day),
				primaryColorName: "ghost-color",
			},
		});
		await prismaTest.unlockedTemplate.create({
			data: {
				userId: user.id,
				templateId: previousTpl.id,
				unlockedAt: new Date(now.getTime() - 10 * day),
			},
		});
		await prismaTest.downloadEvent.create({
			data: {
				variant: "WITHOUT_LOGO",
				userId: user.id,
				templateId: previousTpl.id,
				createdAt: new Date(now.getTime() - 10 * day),
				primaryColorName: "ghost-color",
			},
		});

		const stats = await adminDashboardService.getCvStats("7d", now);

		expect(stats.createdCountDelta).not.toBeNull();
		expect(stats.templatesUsedDelta).not.toBeNull();
		expect(stats.previousTopTemplates).not.toBeNull();
		expect(stats.previousTopColors).not.toBeNull();

		expect(stats.topTemplates.some((t) => t.templateId === currentTpl.id)).toBe(true);
		expect(stats.previousTopTemplates!.some((t) => t.templateId === previousTpl.id)).toBe(true);

		const indigo = stats.topColors.find((c) => c.name === "dashboard-indigo");
		expect(indigo?.primary).toBe("-700");

		const ghost = stats.previousTopColors!.find((c) => c.name === "ghost-color");
		expect(ghost).toBeTruthy();
		expect(ghost!.primary).toBeNull();
	});

	it("falls back to templateId when template row is missing", async () => {
		const now = new Date();
		const user = await createTestUser();
		const orphanId = `orphan-tpl-${Date.now()}`;

		await prismaTest.downloadEvent.create({
			data: {
				variant: "WITH_LOGO",
				userId: user.id,
				templateId: orphanId,
				createdAt: now,
			},
		});

		const stats = await adminDashboardService.getCvStats("7d", now);
		const hit = stats.topTemplates.find((t) => t.templateId === orphanId);
		expect(hit?.name).toBe(orphanId);
	});
});

describe("adminDashboardService AI / API error deltas", () => {
	it("computes AI deltas vs previous period", async () => {
		const now = new Date("2026-09-21T12:00:00.000Z");
		const day = 24 * 60 * 60 * 1000;
		const user = await createTestUser();

		await prismaTest.aiEvent.createMany({
			data: [
				{
					feature: "IMPORT_CV",
					userId: user.id,
					createdAt: new Date(now.getTime() - 1 * day),
				},
				{
					feature: "REVIEW_CV",
					userId: user.id,
					createdAt: new Date(now.getTime() - 10 * day),
				},
				{
					feature: "MATCH_JOB",
					userId: user.id,
					createdAt: new Date(now.getTime() - 1 * day),
				},
				{
					feature: "MATCH_ROME_FICHE",
					userId: user.id,
					createdAt: new Date(now.getTime() - 10 * day),
				},
			],
		});

		const stats = await adminDashboardService.getAiStats("7d", now);
		expect(stats.totalDelta).not.toBeNull();
		expect(stats.importCvDelta).not.toBeNull();
		expect(stats.reviewCvDelta).not.toBeNull();
		expect(stats.rewriteSectionDelta).not.toBeNull();
		expect(stats.coverLetterDelta).not.toBeNull();
		expect(stats.matchJobDelta).not.toBeNull();
		expect(stats.matchRomeFicheDelta).not.toBeNull();
		expect(stats.uniqueUsersDelta).not.toBeNull();
		expect(stats.importCv).toBeGreaterThanOrEqual(1);
		expect(stats.matchJob).toBeGreaterThanOrEqual(1);
		expect(stats.matchRomeFiche).toBe(0);
	});

	it("returns null AI deltas for all-time", async () => {
		const stats = await adminDashboardService.getAiStats("all");
		expect(stats.totalDelta).toBeNull();
		expect(stats.uniqueUsersDelta).toBeNull();
	});

	it("computes API error deltas vs previous period", async () => {
		const now = new Date("2026-09-21T12:00:00.000Z");
		const day = 24 * 60 * 60 * 1000;
		const user = await createTestUser();

		await prismaTest.apiErrorEvent.createMany({
			data: [
				{
					path: "cv.save",
					code: "INTERNAL_SERVER_ERROR",
					message: "now",
					userId: user.id,
					createdAt: new Date(now.getTime() - 1 * day),
				},
				{
					path: "ai.ping",
					code: "TIMEOUT",
					message: "prev",
					userId: user.id,
					createdAt: new Date(now.getTime() - 10 * day),
				},
			],
		});

		const stats = await adminDashboardService.getApiErrorStats("7d", now);
		expect(stats.totalDelta).not.toBeNull();
		expect(stats.internalServerErrorDelta).not.toBeNull();
		expect(stats.tooManyRequestsDelta).not.toBeNull();
		expect(stats.timeoutDelta).not.toBeNull();
		expect(stats.uniqueUsersDelta).not.toBeNull();
	});

	it("returns null API error deltas for all-time", async () => {
		const stats = await adminDashboardService.getApiErrorStats("all");
		expect(stats.totalDelta).toBeNull();
		expect(stats.timeoutDelta).toBeNull();
	});
});

describe("adminDashboardService.getAccountDeletionStats", () => {
	const now = new Date("2026-10-17T12:00:00.000Z");
	const day = 24 * 60 * 60 * 1000;
	const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * day);

	it("compte par type et par période, avec totaux et écart vs période précédente", async () => {
		await prismaTest.accountDeletionEvent.createMany({
			data: [
				{ type: "REQUESTED", createdAt: at(1) },
				{ type: "REQUESTED", createdAt: at(3) },
				{ type: "REQUESTED", createdAt: at(10) }, // période précédente (7-14 j)
				{ type: "REQUESTED", createdAt: at(60) }, // hors fenêtres
				{ type: "RESTORED", createdAt: at(2) },
				{ type: "PURGED", createdAt: at(5) },
				{ type: "PURGED", createdAt: at(40) },
			],
		});

		const stats = await adminDashboardService.getAccountDeletionStats("7d", now);

		expect(stats).toEqual({
			ready: true,
			requested: 2,
			restored: 1,
			purged: 1,
			requestedAllTime: 4,
			restoredAllTime: 1,
			purgedAllTime: 2,
			requestedDelta: 1,
		});
	});

	it("période all : tout est compté, pas d'écart", async () => {
		await prismaTest.accountDeletionEvent.createMany({
			data: [
				{ type: "REQUESTED", createdAt: at(1) },
				{ type: "REQUESTED", createdAt: at(400) },
			],
		});

		const stats = await adminDashboardService.getAccountDeletionStats("all", now);

		expect(stats.requested).toBe(2);
		expect(stats.requestedDelta).toBeNull();
	});

	it("ne contient aucune donnée personnelle", async () => {
		await prismaTest.accountDeletionEvent.create({ data: { type: "REQUESTED" } });
		const stats = await adminDashboardService.getAccountDeletionStats("all");
		expect(Object.keys(stats).sort()).toEqual([
			"purged",
			"purgedAllTime",
			"ready",
			"requested",
			"requestedAllTime",
			"requestedDelta",
			"restored",
			"restoredAllTime",
		]);
		const columns = Object.keys(await prismaTest.accountDeletionEvent.findFirstOrThrow());
		expect(columns.sort()).toEqual(["createdAt", "id", "type"]);
	});
});

describe("adminDashboardService.getFunnelStats", () => {
	const now = new Date("2026-11-23T12:00:00.000Z");
	const day = 24 * 60 * 60 * 1000;
	const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * day);
	let seq = 0;

	async function createUserAt(daysAgo: number) {
		seq += 1;
		return prismaTest.user.create({
			data: {
				email: `funnel-${Date.now()}-${seq}@test.com`,
				password: "123",
				createdAt: at(daysAgo),
			},
		});
	}

	it("compte les utilisateurs distincts de la cohorte à chaque étape, avec taux", async () => {
		const template = await createTestTemplate();

		// Cohorte 7 j : 4 inscrits
		const full = await createUserAt(2); // profil + CV + DL + achat + IA
		const partial = await createUserAt(3); // profil + CV
		const onlySignup = await createUserAt(4);
		const noProfileCv = await createUserAt(1); // CV sans profil
		// Hors cohorte (ancien) mais actif : ne doit pas être compté
		const old = await createUserAt(30);

		for (const u of [full, partial, old]) {
			await createTestProfile(u.id, "Jean", "Dupont");
		}
		for (const u of [full, partial, noProfileCv, old]) {
			await createCV(u.id, template.id, "CV");
		}
		// Deux CV + deux DL pour `full` : doit rester compté une seule fois
		await createCV(full.id, template.id, "CV 2");
		await prismaTest.downloadEvent.createMany({
			data: [
				{ userId: full.id, variant: "WITH_LOGO" },
				{ userId: full.id, variant: "WITHOUT_LOGO" },
				{ userId: old.id, variant: "WITH_LOGO" },
			],
		});
		await prismaTest.order.createMany({
			data: [
				{
					userId: full.id,
					status: "PAID",
					productLabel: "Pack",
					amountCents: 500,
					stripeSessionId: `cs_funnel_paid_${seq}`,
					stripePriceId: "price_f",
				},
				{
					userId: partial.id,
					status: "PENDING", // non payé : ne compte pas
					productLabel: "Pack",
					amountCents: 500,
					stripeSessionId: `cs_funnel_pending_${seq}`,
					stripePriceId: "price_f",
				},
			],
		});
		await prismaTest.aiEvent.create({ data: { feature: "REVIEW_CV", userId: full.id } });
		// 1 inscrit dans la période précédente (7-14 j)
		await createUserAt(10);
		void onlySignup;

		const funnel = await adminDashboardService.getFunnelStats("7d", now);

		expect(funnel.ready).toBe(true);
		expect(funnel.steps).toEqual([
			{ key: "signup", count: 4, rateFromSignup: 100, rateFromPrevious: null },
			{ key: "profile", count: 2, rateFromSignup: 50, rateFromPrevious: 50 },
			{ key: "cv", count: 3, rateFromSignup: 75, rateFromPrevious: 150 },
			{ key: "download", count: 1, rateFromSignup: 25, rateFromPrevious: 33.3 },
			{ key: "purchase", count: 1, rateFromSignup: 25, rateFromPrevious: 100 },
		]);
		expect(funnel.ai).toEqual({ count: 1, rateFromSignup: 25 });
		expect(funnel.signupsDelta).toBe(3);
	});

	it("cohorte vide : zéros, taux null, pas de division par zéro", async () => {
		const funnel = await adminDashboardService.getFunnelStats("7d", now);

		expect(funnel.steps.every((s) => s.count === 0)).toBe(true);
		expect(funnel.steps.every((s) => s.rateFromSignup === null)).toBe(true);
		expect(funnel.ai).toEqual({ count: 0, rateFromSignup: null });
	});

	it("période all : tous les comptes, pas d'écart", async () => {
		await createUserAt(1);
		await createUserAt(500);

		const funnel = await adminDashboardService.getFunnelStats("all", now);

		expect(funnel.steps[0]?.count).toBe(2);
		expect(funnel.signupsDelta).toBeNull();
	});
});

describe("adminDashboardService.getAcquisitionStats", () => {
	const now = new Date("2026-11-23T12:00:00.000Z");
	const day = 24 * 60 * 60 * 1000;
	const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * day);
	let seq = 0;

	async function createUser(daysAgo: number, source: string | null) {
		seq += 1;
		return prismaTest.user.create({
			data: {
				email: `acq-${Date.now()}-${seq}@test.com`,
				password: "123",
				createdAt: at(daysAgo),
				acquisitionSource: source,
			},
		});
	}

	it("ventile inscrits, téléchargements et achats par source, « inconnu » en dernier", async () => {
		const linkedinA = await createUser(1, "linkedin");
		const linkedinB = await createUser(2, "linkedin");
		await createUser(3, "google.com");
		await createUser(4, null);
		// Hors cohorte (ancien) : ne doit pas compter
		await createUser(30, "linkedin");

		await prismaTest.downloadEvent.createMany({
			data: [
				{ userId: linkedinA.id, variant: "WITH_LOGO" },
				{ userId: linkedinA.id, variant: "WITHOUT_LOGO" }, // même user : compté une fois
			],
		});
		await prismaTest.order.create({
			data: {
				userId: linkedinB.id,
				status: "PAID",
				productLabel: "Pack",
				amountCents: 500,
				stripeSessionId: `cs_acq_paid_${seq}`,
				stripePriceId: "price_a",
			},
		});

		const stats = await adminDashboardService.getAcquisitionStats("7d", now);

		expect(stats.rows).toEqual([
			{ source: "linkedin", signups: 2, downloads: 1, purchases: 1 },
			{ source: "google.com", signups: 1, downloads: 0, purchases: 0 },
			{ source: null, signups: 1, downloads: 0, purchases: 0 },
		]);
	});

	it("regroupe les sources au-delà du top 8 dans « autres »", async () => {
		for (let i = 0; i < 10; i += 1) {
			await createUser(1, `source-${i}`);
		}
		// source-0 a 2 inscrits : elle passe devant, les 2 dernières (ordre alphabétique) sont regroupées
		await createUser(1, "source-0");

		const stats = await adminDashboardService.getAcquisitionStats("7d", now);

		expect(stats.rows).toHaveLength(9);
		expect(stats.rows[0]).toEqual({ source: "source-0", signups: 2, downloads: 0, purchases: 0 });
		expect(stats.rows.at(-1)).toEqual({ source: "autres", signups: 2, downloads: 0, purchases: 0 });
	});

	it("cohorte vide : aucune ligne", async () => {
		const stats = await adminDashboardService.getAcquisitionStats("7d", now);
		expect(stats.rows).toEqual([]);
	});

	it("période all : tous les comptes", async () => {
		await createUser(1, "linkedin");
		await createUser(500, "linkedin");

		const stats = await adminDashboardService.getAcquisitionStats("all", now);

		expect(stats.rows).toEqual([{ source: "linkedin", signups: 2, downloads: 0, purchases: 0 }]);
	});
});
