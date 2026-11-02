import { describe, expect, it } from "vitest";
import { formatActivityDate, nextActionView } from "../../../src/features/profile/dashboardView";

const ctx = { percent: 50, missing: ["Expériences", "Langues"], firstCvId: "cv_1" };

describe("nextActionView", () => {
	it("créer le profil → formulaire informations", () => {
		expect(nextActionView("CREATE_PROFILE", ctx).href).toBe("/profile/informations");
	});

	it("compléter le profil : pourcentage et rubriques manquantes dans le texte", () => {
		const view = nextActionView("COMPLETE_PROFILE", ctx);

		expect(view.title).toContain("50 %");
		expect(view.description).toBe("Il manque encore : expériences, langues.");
	});

	it("compléter le profil sans liste → texte générique", () => {
		const view = nextActionView("COMPLETE_PROFILE", { ...ctx, missing: [] });

		expect(view.description).not.toContain("manque");
	});

	it("créer un CV → catalogue", () => {
		expect(nextActionView("CREATE_CV", ctx).href).toBe("/modeles");
	});

	it("télécharger → ancre vers la liste des CVs", () => {
		expect(nextActionView("DOWNLOAD_CV", ctx).href).toBe("#vos-cvs");
	});

	it("comparer à une annonce → éditeur du premier CV, ou liste si aucun", () => {
		expect(nextActionView("MATCH_JOB", ctx).href).toBe("/cv/cv_1");
		expect(nextActionView("MATCH_JOB", { ...ctx, firstCvId: null }).href).toBe("#vos-cvs");
	});
});

describe("formatActivityDate", () => {
	const now = new Date(2026, 9, 31);

	it("sans année pour l'année en cours", () => {
		expect(formatActivityDate(new Date(2026, 2, 5), now)).not.toMatch(/2026/);
	});

	it("avec année pour une autre année", () => {
		expect(formatActivityDate(new Date(2025, 2, 5), now)).toMatch(/2025/);
	});
});
