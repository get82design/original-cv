import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../lib/prismaTest";
import { geminiService } from "../../src/services/ai/geminiService";
import { createTestUser } from "../utils/create-test-user";
import { createCV, createUserAndTemplate } from "../utils/create-test-cv-full-flow";
import { createTestCaller, createTestSession } from "./helpers/create-test-caller";

const REVIEW = {
	summary: "CV solide.",
	score: 8,
	strengths: ["Parcours clair"],
	improvements: [],
	quickWins: [],
};

describe("ai.router — résultats conservés", () => {
	let user: Awaited<ReturnType<typeof createTestUser>>;
	let cvId: string;
	let templateId: string;

	beforeEach(async () => {
		const created = await createUserAndTemplate(`ai-results-${Date.now()}@test.com`);
		user = created.user;
		templateId = created.template.id;
		cvId = (await createCV(user.id, templateId)).id;
		await prismaTest.user.update({
			where: { id: user.id },
			data: { downloadCredits: 50, freeDownloadsRemaining: 0 },
		});
		for (const feature of [
			"REVIEW_CV",
			"REWRITE_SECTION",
			"COVER_LETTER",
			"MATCH_JOB",
			"MATCH_ROME_FICHE",
		] as const) {
			await prismaTest.aiFeaturePrice.upsert({
				where: { feature },
				create: { feature, costFree: null, costPaid: 1 },
				update: { costFree: null, costPaid: 1 },
			});
		}
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("reviewCv conserve la relecture sur le CV et renvoie son id", async () => {
		vi.spyOn(geminiService, "reviewCv").mockResolvedValue(REVIEW);
		const caller = await createTestCaller(createTestSession(user));

		const { result } = await caller.ai.reviewCv({ cvText: "CV", paymentMethod: "paid", cvId });

		expect(result?.id).toBeTruthy();
		const listed = await caller.ai.listResults({ cvId });
		expect(listed).toHaveLength(1);
		expect(listed[0]).toMatchObject({
			id: result?.id,
			feature: "REVIEW_CV",
			title: "Relecture générale",
			appliedAt: null,
		});
		expect(listed[0]?.payload).toMatchObject({ summary: "CV solide.", score: 8 });
	});

	it("sans cvId (CV non enregistré), le résultat est conservé hors de tout CV", async () => {
		vi.spyOn(geminiService, "reviewCv").mockResolvedValue(REVIEW);
		const caller = await createTestCaller(createTestSession(user));

		await caller.ai.reviewCv({ cvText: "CV", paymentMethod: "paid" });

		expect(await caller.ai.listResults({ cvId })).toHaveLength(0);
		expect(await caller.ai.listResults({})).toHaveLength(1);
	});

	it("rejette le CV d’un autre utilisateur avant d’appeler Gemini ni de débiter", async () => {
		const other = await createTestUser();
		const foreignCv = await createCV(other.id, templateId, "CV étranger");
		const spy = vi.spyOn(geminiService, "reviewCv").mockResolvedValue(REVIEW);
		const caller = await createTestCaller(createTestSession(user));

		await expect(
			caller.ai.reviewCv({ cvText: "CV", paymentMethod: "paid", cvId: foreignCv.id }),
		).rejects.toMatchObject({ code: "NOT_FOUND" });

		expect(spy).not.toHaveBeenCalled();
		expect(await prismaTest.aiResult.count()).toBe(0);
		const refreshed = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(refreshed.downloadCredits).toBe(50);
	});

	it("rewriteSection conserve section + aperçu, puis markRewriteApplied", async () => {
		vi.spyOn(geminiService, "rewriteSection").mockResolvedValue({
			rationale: "Plus clair.",
			rewrittenText: "Dev produit.",
			items: [],
		});
		const caller = await createTestCaller(createTestSession(user));

		const { result } = await caller.ai.rewriteSection({
			sectionType: "description",
			sectionLabel: "Profil",
			sourceText: "Dev motivé",
			paymentMethod: "paid",
			cvId,
		});

		const [stored] = await caller.ai.listResults({ cvId });
		expect(stored).toMatchObject({ feature: "REWRITE_SECTION", title: "Reformulation · Profil" });
		expect(stored?.payload).toMatchObject({
			sectionType: "description",
			sectionLabel: "Profil",
			rewrite: { rewrittenText: "Dev produit." },
		});

		await caller.ai.markRewriteApplied({ id: result?.id ?? "" });
		const [applied] = await caller.ai.listResults({ cvId });
		expect(applied?.appliedAt).toBeInstanceOf(Date);
	});

	it("coverLetter, matchJob et matchRomeFiche conservent leur sortie avec un titre lisible", async () => {
		vi.spyOn(geminiService, "coverLetter").mockResolvedValue({
			letter: "Madame, Monsieur…",
			subject: "Candidature",
		});
		vi.spyOn(geminiService, "matchJob").mockResolvedValue({
			summary: "Bon alignement.",
			score: 8,
			matched: ["SQL"],
			gaps: [],
			keywordsToAdd: [],
		});
		vi.spyOn(geminiService, "matchRomeFiche").mockResolvedValue({
			summary: "Alignement correct.",
			score: 7,
			matched: ["Dev"],
			gaps: [],
			keywordsToAdd: [],
		});
		const caller = await createTestCaller(createTestSession(user));

		await caller.ai.coverLetter({ cvText: "CV", paymentMethod: "paid", companyName: "Acme", cvId });
		await caller.ai.matchJob({
			cvText: "CV",
			paymentMethod: "paid",
			jobOffer: "Offre",
			jobTitle: "Data Analyst",
			cvId,
		});
		await caller.ai.matchRomeFiche({
			cvText: "CV",
			paymentMethod: "paid",
			ficheText: "Fiche",
			libelleRome: "Développement",
			cvId,
		});

		const listed = await caller.ai.listResults({ cvId });
		expect(listed.map((r) => [r.feature, r.title]).sort()).toEqual([
			["COVER_LETTER", "Lettre · Acme"],
			["MATCH_JOB", "Match · Data Analyst"],
			["MATCH_ROME_FICHE", "Fiche · Développement"],
		]);
	});

	it("deleteResult et clearResults n’agissent que sur ses propres résultats", async () => {
		const other = await createTestUser();
		const otherResult = await prismaTest.aiResult.create({
			data: { userId: other.id, feature: "REVIEW_CV", title: "autre", payload: REVIEW },
		});
		const mine = await prismaTest.aiResult.create({
			data: { userId: user.id, cvId, feature: "REVIEW_CV", title: "moi", payload: REVIEW },
		});
		await prismaTest.aiResult.create({
			data: { userId: user.id, cvId, feature: "REVIEW_CV", title: "moi 2", payload: REVIEW },
		});
		const caller = await createTestCaller(createTestSession(user));

		await caller.ai.deleteResult({ id: otherResult.id });
		expect(await prismaTest.aiResult.count({ where: { id: otherResult.id } })).toBe(1);

		await caller.ai.deleteResult({ id: mine.id });
		expect(await caller.ai.listResults({ cvId })).toHaveLength(1);

		await caller.ai.clearResults({ cvId });
		expect(await caller.ai.listResults({ cvId })).toHaveLength(0);
		expect(await prismaTest.aiResult.count({ where: { id: otherResult.id } })).toBe(1);
	});

	it("attachResults rattache les résultats d'un CV neuf au CV enregistré", async () => {
		vi.spyOn(geminiService, "reviewCv").mockResolvedValue(REVIEW);
		const caller = await createTestCaller(createTestSession(user));
		const { result } = await caller.ai.reviewCv({ cvText: "CV", paymentMethod: "paid" });

		await caller.ai.attachResults({ cvId, ids: [result?.id ?? ""] });

		expect(await caller.ai.listResults({})).toHaveLength(0);
		expect(await caller.ai.listResults({ cvId })).toHaveLength(1);
	});

	it("attachResults refuse le CV d'un autre utilisateur", async () => {
		const other = await createTestUser();
		const foreignCv = await createCV(other.id, templateId, "CV étranger");
		const caller = await createTestCaller(createTestSession(user));

		await expect(caller.ai.attachResults({ cvId: foreignCv.id, ids: ["x"] })).rejects.toMatchObject(
			{
				code: "NOT_FOUND",
			},
		);
	});

	it("rejette les appels non authentifiés", async () => {
		const caller = await createTestCaller(null);

		await expect(caller.ai.listResults({ cvId })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
		await expect(caller.ai.deleteResult({ id: "x" })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.ai.clearResults({ cvId })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.ai.attachResults({ cvId, ids: [] })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.ai.markRewriteApplied({ id: "x" })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
	});
});
