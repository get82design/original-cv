import { beforeEach, describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { aiBillingService } from "../../../src/services/ai/aiBillingService";
import { aiResultService, MAX_AI_RESULTS_PER_CV } from "../../../src/services/ai/aiResultService";
import { NotFoundError } from "../../../src/services/errors";
import { createTestUser } from "../../utils/create-test-user";
import { createCV, createUserAndTemplate } from "../../utils/create-test-cv-full-flow";

const REVIEW = {
	summary: "CV solide.",
	score: 8,
	strengths: ["Parcours clair"],
	improvements: [],
	quickWins: [],
};

const REWRITE = {
	sectionType: "description" as const,
	sectionLabel: "Profil",
	rewrite: { rationale: "Plus clair.", rewrittenText: "Dev produit.", items: [] },
};

function createResult(
	userId: string,
	cvId: string | null,
	overrides: Partial<{ title: string; createdAt: Date }> = {},
) {
	return prismaTest.aiResult.create({
		data: {
			userId,
			cvId,
			feature: "REVIEW_CV",
			title: overrides.title ?? "Relecture générale",
			payload: REVIEW,
			...(overrides.createdAt ? { createdAt: overrides.createdAt } : {}),
		},
	});
}

describe("aiResultService", () => {
	let userId: string;
	let cvId: string;
	let templateId: string;

	beforeEach(async () => {
		const { user, template } = await createUserAndTemplate(`ai-result-${Date.now()}@test.com`);
		userId = user.id;
		templateId = template.id;
		cvId = (await createCV(user.id, templateId)).id;
	});

	describe("list", () => {
		it("renvoie les résultats du CV, les plus récents d’abord, payload validé", async () => {
			await createResult(userId, cvId, { title: "ancien", createdAt: new Date("2026-01-01") });
			await createResult(userId, cvId, { title: "récent", createdAt: new Date("2026-02-01") });

			const results = await aiResultService.list(userId, cvId);

			expect(results.map((r) => r.title)).toEqual(["récent", "ancien"]);
			expect(results[0]?.feature).toBe("REVIEW_CV");
			expect(results[0]?.payload).toMatchObject({ summary: "CV solide.", score: 8 });
			expect(results[0]?.createdAt).toBeInstanceOf(Date);
		});

		it("ne mélange pas les CV ni les utilisateurs", async () => {
			const other = await createTestUser();
			const otherCv = await createCV(userId, templateId, "Autre CV");
			const otherUserCv = await createCV(other.id, templateId, "CV de l’autre");

			await createResult(userId, cvId, { title: "mon CV" });
			await createResult(userId, otherCv.id, { title: "mon autre CV" });
			await createResult(userId, null, { title: "CV non enregistré" });
			await createResult(other.id, otherUserCv.id, { title: "à l’autre" });

			expect((await aiResultService.list(userId, cvId)).map((r) => r.title)).toEqual(["mon CV"]);
			expect((await aiResultService.list(userId, null)).map((r) => r.title)).toEqual([
				"CV non enregistré",
			]);
			// Même en connaissant l’id d’un CV étranger, rien ne remonte.
			expect(await aiResultService.list(userId, otherUserCv.id)).toEqual([]);
		});

		it("ignore une ligne dont le payload ne correspond plus au schéma", async () => {
			await createResult(userId, cvId, { title: "valide" });
			await prismaTest.aiResult.create({
				data: {
					userId,
					cvId,
					feature: "COVER_LETTER",
					title: "payload périmé",
					payload: { forme: "obsolète" },
				},
			});

			const results = await aiResultService.list(userId, cvId);
			expect(results.map((r) => r.title)).toEqual(["valide"]);
		});
	});

	describe("assertCvOwned", () => {
		it("accepte son CV, l’absence de CV, et rejette le CV d’autrui", async () => {
			const other = await createTestUser();
			const foreignCv = await createCV(other.id, templateId);

			await expect(aiResultService.assertCvOwned(userId, cvId)).resolves.toBeUndefined();
			await expect(aiResultService.assertCvOwned(userId, undefined)).resolves.toBeUndefined();
			await expect(aiResultService.assertCvOwned(userId, foreignCv.id)).rejects.toBeInstanceOf(
				NotFoundError,
			);
		});
	});

	describe("conservation via consumeAndLog", () => {
		beforeEach(async () => {
			await prismaTest.aiFeaturePrice.upsert({
				where: { feature: "REVIEW_CV" },
				create: { feature: "REVIEW_CV", costFree: null, costPaid: 1 },
				update: { costFree: null, costPaid: 1 },
			});
			await prismaTest.user.update({
				where: { id: userId },
				data: { downloadCredits: 100 },
			});
		});

		it("écrit le résultat avec le débit, dans la même transaction", async () => {
			const { result } = await aiBillingService.consumeAndLog({
				userId,
				feature: "REVIEW_CV",
				choice: "paid",
				result: { cvId, feature: "REVIEW_CV", title: "Relecture générale", payload: REVIEW },
			});

			expect(result?.id).toBeTruthy();
			const rows = await prismaTest.aiResult.findMany({ where: { userId } });
			expect(rows).toHaveLength(1);
			expect(rows[0]).toMatchObject({ cvId, feature: "REVIEW_CV", appliedAt: null });
		});

		it("ne débite rien et ne conserve rien si le CV n’est pas le sien", async () => {
			const other = await createTestUser();
			const foreignCv = await createCV(other.id, templateId);

			await expect(
				aiBillingService.consumeAndLog({
					userId,
					feature: "REVIEW_CV",
					choice: "paid",
					result: {
						cvId: foreignCv.id,
						feature: "REVIEW_CV",
						title: "Relecture générale",
						payload: REVIEW,
					},
				}),
			).rejects.toBeInstanceOf(NotFoundError);

			expect(await prismaTest.aiResult.count()).toBe(0);
			expect(await prismaTest.aiEvent.count({ where: { userId } })).toBe(0);
			const refreshed = await prismaTest.user.findUniqueOrThrow({ where: { id: userId } });
			expect(refreshed.downloadCredits).toBe(100);
		});

		it(`plafonne à ${MAX_AI_RESULTS_PER_CV} résultats par CV en supprimant les plus anciens`, async () => {
			const base = new Date("2026-01-01").getTime();
			await prismaTest.aiResult.createMany({
				data: Array.from({ length: MAX_AI_RESULTS_PER_CV }, (_, i) => ({
					userId,
					cvId,
					feature: "REVIEW_CV" as const,
					title: `r${i}`,
					payload: REVIEW,
					createdAt: new Date(base + i * 1000),
				})),
			});
			// Un autre CV (et un autre bucket « null ») ne sont pas touchés par le plafond.
			await createResult(userId, null, { title: "sans CV" });

			await aiBillingService.consumeAndLog({
				userId,
				feature: "REVIEW_CV",
				choice: "paid",
				result: { cvId, feature: "REVIEW_CV", title: "nouveau", payload: REVIEW },
			});

			const rows = await aiResultService.list(userId, cvId);
			expect(rows).toHaveLength(MAX_AI_RESULTS_PER_CV);
			expect(rows[0]?.title).toBe("nouveau");
			expect(rows.map((r) => r.title)).not.toContain("r0");
			expect(rows.map((r) => r.title)).toContain("r1");
			expect(await aiResultService.list(userId, null)).toHaveLength(1);
		});
	});

	describe("delete / clear", () => {
		it("supprime un résultat à soi, jamais celui d’un autre", async () => {
			const other = await createTestUser();
			const mine = await createResult(userId, cvId);
			const theirs = await createResult(other.id, null);

			await aiResultService.delete(userId, theirs.id);
			expect(await prismaTest.aiResult.count({ where: { id: theirs.id } })).toBe(1);

			await aiResultService.delete(userId, mine.id);
			expect(await prismaTest.aiResult.count({ where: { id: mine.id } })).toBe(0);
		});

		it("clear efface tous les résultats du CV et seulement ceux-là", async () => {
			const otherCv = await createCV(userId, templateId, "Autre CV");
			await createResult(userId, cvId);
			await createResult(userId, cvId);
			await createResult(userId, otherCv.id);

			await aiResultService.clear(userId, cvId);

			expect(await aiResultService.list(userId, cvId)).toHaveLength(0);
			expect(await aiResultService.list(userId, otherCv.id)).toHaveLength(1);
		});

		it("supprime les résultats avec leur CV", async () => {
			await createResult(userId, cvId);
			await prismaTest.cV.delete({ where: { id: cvId } });
			expect(await prismaTest.aiResult.count({ where: { userId } })).toBe(0);
		});
	});

	describe("attachToCv", () => {
		it("rattache les résultats sans CV au CV enregistré, sans toucher aux autres", async () => {
			const other = await createTestUser();
			const orphan = await createResult(userId, null, { title: "orphelin" });
			const alreadyAttached = await createResult(userId, cvId, { title: "déjà rattaché" });
			const foreign = await createResult(other.id, null, { title: "autre utilisateur" });
			const otherCv = await createCV(userId, templateId, "Autre CV");
			const elsewhere = await createResult(userId, otherCv.id, { title: "ailleurs" });

			await aiResultService.attachToCv(userId, cvId, [
				orphan.id,
				alreadyAttached.id,
				foreign.id,
				elsewhere.id,
			]);

			expect((await aiResultService.list(userId, cvId)).map((r) => r.title).sort()).toEqual([
				"déjà rattaché",
				"orphelin",
			]);
			expect(
				(await prismaTest.aiResult.findUniqueOrThrow({ where: { id: foreign.id } })).cvId,
			).toBeNull();
			expect(
				(await prismaTest.aiResult.findUniqueOrThrow({ where: { id: elsewhere.id } })).cvId,
			).toBe(otherCv.id);
		});

		it("refuse un CV qui n’est pas le sien", async () => {
			const other = await createTestUser();
			const foreignCv = await createCV(other.id, templateId, "CV étranger");
			const orphan = await createResult(userId, null);

			await expect(
				aiResultService.attachToCv(userId, foreignCv.id, [orphan.id]),
			).rejects.toBeInstanceOf(NotFoundError);
			expect(
				(await prismaTest.aiResult.findUniqueOrThrow({ where: { id: orphan.id } })).cvId,
			).toBeNull();
		});
	});

	describe("markRewriteApplied", () => {
		async function createRewrite(forUserId: string) {
			return prismaTest.aiResult.create({
				data: {
					userId: forUserId,
					cvId,
					feature: "REWRITE_SECTION",
					title: "Reformulation · Profil",
					payload: REWRITE,
				},
			});
		}

		it("pose appliedAt une seule fois", async () => {
			const row = await createRewrite(userId);

			await aiResultService.markRewriteApplied(userId, row.id);
			const first = await prismaTest.aiResult.findUniqueOrThrow({ where: { id: row.id } });
			expect(first.appliedAt).toBeInstanceOf(Date);

			await aiResultService.markRewriteApplied(userId, row.id);
			const second = await prismaTest.aiResult.findUniqueOrThrow({ where: { id: row.id } });
			expect(second.appliedAt?.getTime()).toBe(first.appliedAt?.getTime());
		});

		it("rejette un résultat inconnu, d’un autre utilisateur ou d’un autre type", async () => {
			const other = await createTestUser();
			const theirCv = await createCV(other.id, templateId);
			const theirs = await prismaTest.aiResult.create({
				data: {
					userId: other.id,
					cvId: theirCv.id,
					feature: "REWRITE_SECTION",
					title: "x",
					payload: REWRITE,
				},
			});
			const review = await createResult(userId, cvId);

			await expect(aiResultService.markRewriteApplied(userId, "inconnu")).rejects.toBeInstanceOf(
				NotFoundError,
			);
			await expect(aiResultService.markRewriteApplied(userId, theirs.id)).rejects.toBeInstanceOf(
				NotFoundError,
			);
			await expect(aiResultService.markRewriteApplied(userId, review.id)).rejects.toBeInstanceOf(
				NotFoundError,
			);
			const untouched = await prismaTest.aiResult.findUniqueOrThrow({ where: { id: theirs.id } });
			expect(untouched.appliedAt).toBeNull();
		});
	});
});
