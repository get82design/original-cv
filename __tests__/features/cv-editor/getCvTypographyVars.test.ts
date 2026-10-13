import { describe, expect, it } from "vitest";
import {
	getCvTypographyVars,
	SECONDARY_FONT_CATALOG,
} from "../../../src/features/cv-editor/utils/utilsCv/font";
import { secondaryFontSlugSchema } from "../../../src/services/schemas/cvTemplate.schema";

describe("getCvTypographyVars", () => {
	it("sans deuxième police : tous les rôles suivent la police de l'utilisateur", () => {
		const vars = getCvTypographyVars({ fontFamily: "lato" });
		expect(vars["--cv-font-body"]).toBe("var(--font-lato)");
		expect(vars["--cv-font-headerTitle"]).toBe("var(--font-lato)");
		expect(vars["--cv-font-headerSubTitle"]).toBe("var(--font-lato)");
		expect(vars["--cv-font-sectionTitle"]).toBe("var(--font-lato)");
	});

	it("garde la police propre au template pour un rôle qui diffère du corps", () => {
		const vars = getCvTypographyVars({
			fontFamily: "lato",
			roles: { body: "inter", sectionTitle: "playfair" },
		});
		expect(vars["--cv-font-sectionTitle"]).toBe("var(--font-playfair)");
		expect(vars["--cv-font-headerTitle"]).toBe("var(--font-lato)");
	});

	it("la deuxième police ne touche que les rôles ciblés, jamais le corps", () => {
		const vars = getCvTypographyVars({
			fontFamily: "lato",
			secondaryFont: "fraunces",
			secondaryFontTargets: ["headerTitle"],
		});
		expect(vars["--cv-font-headerTitle"]).toBe("var(--font-fraunces)");
		expect(vars["--cv-font-headerSubTitle"]).toBe("var(--font-lato)");
		expect(vars["--cv-font-sectionTitle"]).toBe("var(--font-lato)");
		expect(vars["--cv-font-body"]).toBe("var(--font-lato)");
	});

	it("la deuxième police l'emporte sur la police propre du template pour les rôles ciblés", () => {
		const vars = getCvTypographyVars({
			fontFamily: "lato",
			roles: { body: "inter", sectionTitle: "playfair" },
			secondaryFont: "cinzel",
			secondaryFontTargets: ["sectionTitle", "headerSubTitle"],
		});
		expect(vars["--cv-font-sectionTitle"]).toBe("var(--font-cinzel)");
		expect(vars["--cv-font-headerSubTitle"]).toBe("var(--font-cinzel)");
		expect(vars["--cv-font-headerTitle"]).toBe("var(--font-lato)");
	});

	it("sans cible, la deuxième police n'est appliquée nulle part", () => {
		const vars = getCvTypographyVars({ fontFamily: "lato", secondaryFont: "fraunces" });
		expect(Object.values(vars).some((v) => v.includes("fraunces"))).toBe(false);
	});

	it("le catalogue des polices originales correspond au schéma", () => {
		expect(Object.keys(SECONDARY_FONT_CATALOG).sort()).toEqual(
			[...secondaryFontSlugSchema.options].sort(),
		);
	});
});
