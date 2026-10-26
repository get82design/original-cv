import { describe, expect, it } from "vitest";
import {
	findLockedOptions,
	findUsedPremiumOptions,
	getTemplateCapabilities,
	lockedOptionsMessage,
	parseStoredCapabilities,
	stripLockedOptions,
} from "../../../src/services/commons/premiumOptions";

const withSecondaryFont = {
	layout: { typography: { fontFamily: "inter", secondaryFont: "fraunces" } },
};
const withoutSecondaryFont = { layout: { typography: { fontFamily: "inter" } } };

describe("getTemplateCapabilities", () => {
	it("template gratuit : aucune option, même si capabilities est renseigné", () => {
		expect(getTemplateCapabilities({ isPremium: false })).toEqual([]);
		expect(getTemplateCapabilities({ isPremium: false, capabilities: ["secondaryFont"] })).toEqual(
			[],
		);
	});

	it("premium avec capabilities null ou absent : toutes les options", () => {
		expect(getTemplateCapabilities({ isPremium: true })).toEqual(["secondaryFont"]);
		expect(getTemplateCapabilities({ isPremium: true, capabilities: null })).toEqual([
			"secondaryFont",
		]);
	});

	it("premium avec une liste : seulement celles de la liste, clés inconnues ignorées", () => {
		expect(getTemplateCapabilities({ isPremium: true, capabilities: [] })).toEqual([]);
		expect(
			getTemplateCapabilities({
				isPremium: true,
				capabilities: ["secondaryFont", "secondaryFont", "inconnue"],
			}),
		).toEqual(["secondaryFont"]);
	});

	it("premium avec capabilities illisible : aucune option (refus par défaut)", () => {
		expect(getTemplateCapabilities({ isPremium: true, capabilities: "secondaryFont" })).toEqual([]);
		expect(getTemplateCapabilities({ isPremium: true, capabilities: { a: 1 } })).toEqual([]);
	});
});

describe("parseStoredCapabilities", () => {
	it("null ou absent : toutes les options (null)", () => {
		expect(parseStoredCapabilities(null)).toBeNull();
		expect(parseStoredCapabilities(undefined)).toBeNull();
	});

	it("liste : dédoublonnée, clés inconnues ignorées, [] conservé", () => {
		expect(parseStoredCapabilities([])).toEqual([]);
		expect(parseStoredCapabilities(["secondaryFont", "secondaryFont", "inconnue"])).toEqual([
			"secondaryFont",
		]);
	});

	it("valeur illisible : aucune option", () => {
		expect(parseStoredCapabilities("secondaryFont")).toEqual([]);
		expect(parseStoredCapabilities({ a: 1 })).toEqual([]);
	});
});

describe("findUsedPremiumOptions / findLockedOptions", () => {
	it("détecte la deuxième police", () => {
		expect(findUsedPremiumOptions(withSecondaryFont)).toEqual(["secondaryFont"]);
		expect(findUsedPremiumOptions(withoutSecondaryFont)).toEqual([]);
	});

	it("ne plante pas sur un layoutGeneral absent ou mal formé", () => {
		expect(findUsedPremiumOptions(undefined)).toEqual([]);
		expect(findUsedPremiumOptions(null)).toEqual([]);
		expect(findUsedPremiumOptions({})).toEqual([]);
		expect(findUsedPremiumOptions({ layout: null })).toEqual([]);
		expect(findUsedPremiumOptions("texte")).toEqual([]);
	});

	it("renvoie seulement les options utilisées et non permises", () => {
		expect(findLockedOptions(withSecondaryFont, [])).toEqual(["secondaryFont"]);
		expect(findLockedOptions(withSecondaryFont, ["secondaryFont"])).toEqual([]);
		expect(findLockedOptions(withoutSecondaryFont, [])).toEqual([]);
	});

	it("stripLockedOptions retire la deuxième police interdite sans muter l'original", () => {
		const stripped = stripLockedOptions(withSecondaryFont, []);
		expect(stripped.layout.typography).toEqual({ fontFamily: "inter" });
		expect(withSecondaryFont.layout.typography.secondaryFont).toBe("fraunces");
	});

	it("stripLockedOptions garde tout quand l'option est permise ou absente", () => {
		expect(stripLockedOptions(withSecondaryFont, ["secondaryFont"])).toBe(withSecondaryFont);
		expect(stripLockedOptions(withoutSecondaryFont, [])).toBe(withoutSecondaryFont);
		expect(stripLockedOptions(undefined, [])).toBeUndefined();
	});

	it("lockedOptionsMessage nomme l'option", () => {
		expect(lockedOptionsMessage(["secondaryFont"])).toBe(
			"Option réservée aux modèles premium : Deuxième police",
		);
	});
});
