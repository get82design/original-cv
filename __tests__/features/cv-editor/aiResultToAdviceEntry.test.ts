import { describe, expect, it } from "vitest";
import { aiResultToAdviceEntry } from "../../../src/features/cv-editor/utils/aiResultToAdviceEntry";

const createdAt = new Date("2026-10-18T14:32:00Z");

describe("aiResultToAdviceEntry", () => {
	it("relecture : le payload est la review affichée, l’id et la date sont conservés", () => {
		const review = {
			summary: "CV solide.",
			score: 8,
			strengths: ["Parcours clair"],
			improvements: [],
			quickWins: [],
		};

		const entry = aiResultToAdviceEntry({
			id: "r1",
			feature: "REVIEW_CV",
			title: "Relecture générale",
			createdAt,
			payload: review,
		});

		expect(entry).toMatchObject({
			id: "r1",
			kind: "review-cv",
			title: "Relecture générale",
			createdAt: createdAt.getTime(),
			review,
		});
	});

	it("lettre : résumé tronqué à 400 caractères, objet en quick win, lettre complète gardée", () => {
		const coverLetter = { letter: "x".repeat(900), subject: "Candidature" };

		const entry = aiResultToAdviceEntry({
			id: "r2",
			feature: "COVER_LETTER",
			title: "Lettre · Acme",
			createdAt,
			payload: coverLetter,
		});

		expect(entry.kind).toBe("cover-letter");
		expect(entry.review.summary).toHaveLength(400);
		expect(entry.review.quickWins).toEqual(["Candidature"]);
		expect(entry.review.score).toBeNull();
		expect(entry.coverLetter).toBe(coverLetter);
	});

	it("comparaison annonce vs fiche ROME : même carte, seule la fiche porte matchRomeFiche", () => {
		const match = {
			summary: "Bon alignement.",
			score: 7,
			matched: ["SQL"],
			gaps: [{ area: "Cloud", suggestion: "Ajouter AWS." }],
			keywordsToAdd: ["dashboard"],
		};

		const job = aiResultToAdviceEntry({
			id: "r3",
			feature: "MATCH_JOB",
			title: "Match · Acme",
			createdAt,
			payload: match,
		});
		const fiche = aiResultToAdviceEntry({
			id: "r4",
			feature: "MATCH_ROME_FICHE",
			title: "Fiche · Dev",
			createdAt,
			payload: match,
		});

		expect(job.kind).toBe("match-job");
		expect(job.matchRomeFiche).toBeUndefined();
		expect(job.review).toMatchObject({ summary: "Bon alignement.", score: 7, strengths: ["SQL"] });
		expect(job.review.improvements).toEqual([
			{ area: "Cloud", suggestion: "Ajouter AWS.", finding: "Ajouter AWS.", evidence: "" },
		]);
		expect(job.matchJob).toBe(match);
		expect(fiche.kind).toBe("match-rome-fiche");
		expect(fiche.matchRomeFiche).toBe(true);
	});

	it("comparaison sans note : score null", () => {
		const entry = aiResultToAdviceEntry({
			id: "r5",
			feature: "MATCH_JOB",
			title: "Comparaison annonce",
			createdAt,
			payload: { summary: "Peu d’infos.", matched: [], gaps: [], keywordsToAdd: [] },
		});

		expect(entry.review.score).toBeNull();
	});

	it("reformulation : aperçu et section gardés, appliquée seulement si appliedAt est posé", () => {
		const payload = {
			sectionType: "description" as const,
			sectionLabel: "Profil",
			rewrite: { rationale: "Plus clair.", rewrittenText: "Dev produit.", items: [] },
		};

		const pending = aiResultToAdviceEntry({
			id: "r6",
			feature: "REWRITE_SECTION",
			title: "Reformulation · Profil",
			createdAt,
			appliedAt: null,
			payload,
		});
		const applied = aiResultToAdviceEntry({
			id: "r6",
			feature: "REWRITE_SECTION",
			title: "Reformulation · Profil",
			createdAt,
			appliedAt: new Date(),
			payload,
		});

		expect(pending.kind).toBe("rewrite-section");
		expect(pending.review.summary).toBe("Plus clair.");
		expect(pending.rewrite).toBe(payload.rewrite);
		expect(pending.rewriteSectionType).toBe("description");
		expect(pending.rewriteApplied).toBe(false);
		expect(applied.rewriteApplied).toBe(true);
	});

	it("accepte une date en millisecondes (résultat tout juste généré)", () => {
		const entry = aiResultToAdviceEntry({
			id: "r7",
			feature: "REVIEW_CV",
			title: "Relecture générale",
			createdAt: 1_760_000_000_000,
			payload: { summary: "ok", score: null, strengths: [], improvements: [], quickWins: [] },
		});

		expect(entry.createdAt).toBe(1_760_000_000_000);
	});
});
