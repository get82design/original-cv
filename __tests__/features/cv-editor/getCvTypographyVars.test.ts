import { describe, expect, it } from "vitest";
import { sharedLayout } from "../../../prisma/seedDatas/cv-template/_shared/layouts";
import {
	getCvTypographyVars,
	SECONDARY_FONT_CATALOG,
} from "../../../src/features/cv-editor/utils/utilsCv/font";
import {
	secondaryFontSlugSchema,
	templateLayoutSchema,
} from "../../../src/services/schemas/cvTemplate.schema";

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

describe("police de rôle imposée par un template : catalogue secondaire", () => {
	it("Poiret One est au catalogue secondaire", () => {
		expect(SECONDARY_FONT_CATALOG.poiretOne).toEqual({
			label: "Poiret One",
			cssVar: "--font-poiretOne",
		});
	});

	it("un rôle peut être une police du catalogue secondaire (nom et titres en Poiret One)", () => {
		const vars = getCvTypographyVars({
			fontFamily: "openSans",
			roles: {
				body: "openSans",
				headerTitle: "poiretOne",
				headerSubTitle: "openSans",
				sectionTitle: "poiretOne",
			},
		});
		expect(vars["--cv-font-headerTitle"]).toBe("var(--font-poiretOne)");
		expect(vars["--cv-font-sectionTitle"]).toBe("var(--font-poiretOne)");
		// un rôle égal au corps du template suit la police de l'utilisateur
		expect(vars["--cv-font-headerSubTitle"]).toBe("var(--font-openSans)");
		expect(vars["--cv-font-body"]).toBe("var(--font-openSans)");
	});

	it("le corps n'est jamais remplacé, et un rôle de base garde son comportement", () => {
		const vars = getCvTypographyVars({
			fontFamily: "inter",
			roles: {
				body: "inter",
				headerTitle: "playfair",
				headerSubTitle: "inter",
				sectionTitle: "inter",
			},
		});
		expect(vars["--cv-font-headerTitle"]).toBe("var(--font-playfair)");
		expect(vars["--cv-font-body"]).toBe("var(--font-inter)");
	});

	it("le schéma accepte une police secondaire comme police de rôle, pas pour le corps", () => {
		const base = { ...sharedLayout };
		const typography = (roles: Record<string, string>) => ({
			...base,
			typography: { fontFamily: "inter", roles },
		});
		expect(
			templateLayoutSchema.safeParse(
				typography({
					body: "inter",
					headerTitle: "poiretOne",
					headerSubTitle: "inter",
					sectionTitle: "poiretOne",
				}),
			).success,
		).toBe(true);
		expect(
			templateLayoutSchema.safeParse(
				typography({
					body: "poiretOne",
					headerTitle: "inter",
					headerSubTitle: "inter",
					sectionTitle: "inter",
				}),
			).success,
		).toBe(false);
		expect(
			templateLayoutSchema.safeParse(
				typography({
					body: "inter",
					headerTitle: "inconnue",
					headerSubTitle: "inter",
					sectionTitle: "inter",
				}),
			).success,
		).toBe(false);
	});
});
