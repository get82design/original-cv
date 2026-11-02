import { describe, expect, it } from "vitest";
import {
	computeProfileCompleteness,
	type DashboardActivity,
	mergeActivity,
	type ProfileSectionCounts,
	pickNextAction,
} from "../../../src/services/user/dashboardLogic";

const EMPTY: ProfileSectionCounts = {
	hasContact: false,
	hasDescription: false,
	experiences: 0,
	educations: 0,
	formations: 0,
	skillGroups: 0,
	competenceGroups: 0,
	languages: 0,
};

describe("computeProfileCompleteness", () => {
	it("profil vide : 0 % et toutes les rubriques à compléter", () => {
		const result = computeProfileCompleteness(EMPTY);

		expect(result).toMatchObject({ percent: 0, filled: 0, total: 6 });
		expect(result.missing).toEqual([
			"Coordonnées",
			"Description",
			"Expériences",
			"Formation",
			"Compétences",
			"Langues",
		]);
	});

	it("profil complet : 100 % et rien à compléter", () => {
		const result = computeProfileCompleteness({
			hasContact: true,
			hasDescription: true,
			experiences: 2,
			educations: 1,
			formations: 0,
			skillGroups: 1,
			competenceGroups: 0,
			languages: 1,
		});

		expect(result).toMatchObject({ percent: 100, filled: 6, missing: [] });
	});

	it("éducation ou formation suffit pour la rubrique Formation, groupe de compétences ou de skills pour Compétences", () => {
		const viaFormation = computeProfileCompleteness({ ...EMPTY, formations: 1 });
		const viaCompetences = computeProfileCompleteness({ ...EMPTY, competenceGroups: 1 });

		expect(viaFormation.missing).not.toContain("Formation");
		expect(viaCompetences.missing).not.toContain("Compétences");
	});

	it("arrondit le pourcentage (2/6 → 33)", () => {
		const result = computeProfileCompleteness({ ...EMPTY, hasContact: true, languages: 1 });

		expect(result.percent).toBe(33);
	});
});

describe("pickNextAction", () => {
	const base = { hasProfile: true, profilePercent: 100, cvCount: 1, downloadCount: 1 };

	it("sans profil → créer le profil", () => {
		expect(pickNextAction({ ...base, hasProfile: false, profilePercent: 0, cvCount: 0 })).toBe(
			"CREATE_PROFILE",
		);
	});

	it("profil incomplet et aucun CV → compléter le profil", () => {
		expect(pickNextAction({ ...base, profilePercent: 50, cvCount: 0 })).toBe("COMPLETE_PROFILE");
	});

	it("profil incomplet mais un CV existe → on ne bloque pas, on passe à la suite", () => {
		expect(pickNextAction({ ...base, profilePercent: 50, downloadCount: 0 })).toBe("DOWNLOAD_CV");
	});

	it("profil complet sans CV → créer un CV", () => {
		expect(pickNextAction({ ...base, cvCount: 0 })).toBe("CREATE_CV");
	});

	it("CV jamais téléchargé → télécharger", () => {
		expect(pickNextAction({ ...base, downloadCount: 0 })).toBe("DOWNLOAD_CV");
	});

	it("parcours terminé → comparer à une annonce", () => {
		expect(pickNextAction(base)).toBe("MATCH_JOB");
	});
});

describe("mergeActivity", () => {
	const item = (id: string, iso: string): DashboardActivity => ({
		id,
		type: "DOWNLOAD",
		at: new Date(iso),
		label: id,
		cvId: null,
		cvTitle: null,
	});

	it("trie toutes les sources par date décroissante", () => {
		const result = mergeActivity(
			[[item("a", "2026-01-01"), item("c", "2026-03-01")], [item("b", "2026-02-01")]],
			10,
		);

		expect(result.map((r) => r.id)).toEqual(["c", "b", "a"]);
	});

	it("limite le nombre d'éléments en gardant les plus récents", () => {
		const result = mergeActivity(
			[[item("a", "2026-01-01"), item("b", "2026-02-01"), item("c", "2026-03-01")]],
			2,
		);

		expect(result.map((r) => r.id)).toEqual(["c", "b"]);
	});

	it("liste vide si aucune source", () => {
		expect(mergeActivity([], 5)).toEqual([]);
	});
});
