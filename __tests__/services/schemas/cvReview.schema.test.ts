import { describe, expect, it } from "vitest";
import {
	buildCvReviewSystemPrompt,
	computeCvReviewAverage,
	CV_REVIEW_EVIDENCE_ABSENT,
	findUnverifiedImprovements,
	isEvidenceInCv,
	cvReviewJsonSchema,
	cvReviewSchema,
} from "../../../src/services/schemas/cvReview.schema";

describe("cvReviewSchema", () => {
	it("accepts a minimal valid review", () => {
		const parsed = cvReviewSchema.parse({
			summary: "CV solide avec une expérience claire.",
			score: 7.5,
			strengths: ["Parcours cohérent"],
			improvements: [
				{
					area: "description",
					priority: "haute",
					finding: "Aucun résultat chiffré.",
					evidence: "Analyste chez Analytical Engine",
					suggestion: "Ajouter des résultats chiffrés.",
				},
			],
			quickWins: ["Titre plus précis"],
		});

		expect(parsed.score).toBe(7.5);
		expect(parsed.improvements).toHaveLength(1);
	});

	it("defaults empty arrays", () => {
		const parsed = cvReviewSchema.parse({
			summary: "Peu d’éléments à évaluer.",
		});
		expect(parsed.strengths).toEqual([]);
		expect(parsed.improvements).toEqual([]);
		expect(parsed.quickWins).toEqual([]);
	});

	it("rejects missing summary", () => {
		const result = cvReviewSchema.safeParse({ score: 5 });
		expect(result.success).toBe(false);
	});

	it("recalcule la note globale comme moyenne des critères notés", () => {
		const parsed = cvReviewSchema.parse({
			summary: "Bon CV.",
			score: 9,
			scores: {
				identity: { score: 8, comment: "Titre clair." },
				content: { score: 7 },
				skills: { score: 6 },
				impact: { score: 5 },
				writing: { score: 9 },
			},
		});
		expect(parsed.score).toBe(7);
	});

	it("ignore les critères null dans la moyenne", () => {
		const parsed = cvReviewSchema.parse({
			summary: "Peu d’infos.",
			scores: { identity: { score: 8 }, impact: { score: null } },
		});
		expect(parsed.score).toBe(8);
	});

	it("garde la note IA si aucun critère n’est noté", () => {
		expect(cvReviewSchema.parse({ summary: "x", score: 6 }).score).toBe(6);
		expect(computeCvReviewAverage({ identity: { score: null } })).toBeNull();
	});

	it("rejette une note de critère hors 0–10", () => {
		const result = cvReviewSchema.safeParse({
			summary: "x",
			scores: { identity: { score: 11 } },
		});
		expect(result.success).toBe(false);
	});

	it("derives JSON Schema and embeds it in the prompt", () => {
		expect(cvReviewJsonSchema).toMatchObject({ type: "object" });
		const prompt = buildCvReviewSystemPrompt({
			cvText: "Ada Lovelace — Analyste",
		});
		expect(prompt).toContain("Ada Lovelace");
		expect(prompt).toContain('"type": "object"');
		expect(prompt).toContain("improvements");
		expect(prompt).toContain("identity");
		expect(prompt).toContain("impact");
	});
});

describe("vérification des preuves", () => {
	const cv = `## Expériences
1. Développeur · ACME · 2020-01-01 → présent
  - Refonte de l’API de facturation
  - Mise en place de la CI/CD`;

	it("accepte un extrait exact, insensible à la casse, aux accents et à la ponctuation", () => {
		expect(isEvidenceInCv("Refonte de l'API de facturation", cv)).toBe(true);
		expect(isEvidenceInCv("développeur, ACME", cv)).toBe(true);
		expect(isEvidenceInCv("MISE EN PLACE DE LA CI/CD", cv)).toBe(true);
	});

	it("accepte les fragments séparés par …", () => {
		expect(isEvidenceInCv("Refonte … facturation", cv)).toBe(true);
	});

	it("refuse un extrait inventé, trop court ou coupé au milieu d’un mot", () => {
		expect(isEvidenceInCv("Pilotage de la migration cloud", cv)).toBe(false);
		expect(isEvidenceInCv("ab", cv)).toBe(false);
		expect(isEvidenceInCv("factur", cv)).toBe(false);
	});

	it("liste les pistes non prouvées et laisse passer l’aveu d’absence", () => {
		const base = { area: "x", finding: "f", suggestion: "s" };
		const review = {
			improvements: [
				{ ...base, evidence: "Mise en place de la CI/CD" },
				{ ...base, evidence: "Leadership d’une équipe de 12 personnes" },
				{ ...base, evidence: CV_REVIEW_EVIDENCE_ABSENT },
			],
		};
		const unverified = findUnverifiedImprovements(review, cv);
		expect(unverified).toHaveLength(1);
		expect(unverified[0]?.evidence).toContain("Leadership");
	});

	it("exige finding et evidence dans chaque piste", () => {
		const result = cvReviewSchema.safeParse({
			summary: "x",
			improvements: [{ area: "a", suggestion: "s" }],
		});
		expect(result.success).toBe(false);
	});
});
