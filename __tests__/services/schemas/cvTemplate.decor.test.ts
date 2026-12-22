import { describe, expect, it } from "vitest";
import { sharedLayout } from "../../../prisma/seedDatas/cv-template/_shared/layouts";
import {
	DECOR_MAX_ITEMS,
	decorItemSchema,
	templateLayoutSchema,
} from "../../../src/services/schemas/cvTemplate.schema";

/** Layout tel qu'enregistré avant l'arrivée des décors (sans clé `decor`). */
function legacyLayout() {
	const { decor: _decor, ...rest } = sharedLayout;
	return rest;
}

describe("templateLayoutSchema — decor", () => {
	it("un layout sans decor (CV déjà enregistré) reste valide, decor = []", () => {
		const parsed = templateLayoutSchema.parse(legacyLayout());
		expect(parsed.decor).toEqual([]);
	});

	it("sidebarFooter reste lu tel quel (rétrocompat Seville)", () => {
		expect(
			templateLayoutSchema.parse({ ...legacyLayout(), sidebarFooter: true }).sidebarFooter,
		).toBe(true);
		expect(templateLayoutSchema.parse(legacyLayout()).sidebarFooter).toBe(false);
	});

	it("accepte une liste de décors et applique les valeurs par défaut", () => {
		const parsed = templateLayoutSchema.parse({
			...legacyLayout(),
			decor: [{ kind: "cornerTriangle" }, { kind: "columnRule", zone: "sidebar", anchor: "right" }],
		});
		expect(parsed.decor[0]).toEqual({
			kind: "cornerTriangle",
			zone: "page",
			pages: "all",
			anchor: "top-left",
			color: "primaryColor",
			opacity: 1,
		});
		expect(parsed.decor[1]).toMatchObject({ kind: "columnRule", zone: "sidebar", anchor: "right" });
	});

	it("refuse un kind inconnu", () => {
		expect(
			templateLayoutSchema.safeParse({ ...legacyLayout(), decor: [{ kind: "wave" }] }).success,
		).toBe(false);
	});

	it(`refuse plus de ${DECOR_MAX_ITEMS} décors`, () => {
		const decor = Array.from({ length: DECOR_MAX_ITEMS + 1 }, () => ({ kind: "cornerTriangle" }));
		expect(templateLayoutSchema.safeParse({ ...legacyLayout(), decor }).success).toBe(false);
	});
});

describe("decorItemSchema", () => {
	it("refuse une opacité hors [0, 1]", () => {
		expect(decorItemSchema.safeParse({ kind: "cornerTriangle", opacity: 1.2 }).success).toBe(false);
		expect(decorItemSchema.safeParse({ kind: "cornerTriangle", opacity: -0.1 }).success).toBe(
			false,
		);
		expect(decorItemSchema.safeParse({ kind: "cornerTriangle", opacity: 0.5 }).success).toBe(true);
	});

	it("refuse une couleur libre (tokens seulement) et une nuance inconnue", () => {
		expect(decorItemSchema.safeParse({ kind: "cornerTriangle", color: "#ff0000" }).success).toBe(
			false,
		);
		expect(decorItemSchema.safeParse({ kind: "cornerTriangle", shade: "-650" }).success).toBe(
			false,
		);
		expect(
			decorItemSchema.safeParse({ kind: "cornerTriangle", color: "gray", shade: "-300" }).success,
		).toBe(true);
	});

	it("refuse un ancrage ou des pages inconnus", () => {
		expect(decorItemSchema.safeParse({ kind: "columnRule", anchor: "middle" }).success).toBe(false);
		expect(decorItemSchema.safeParse({ kind: "columnRule", pages: "second" }).success).toBe(false);
	});
});

describe("decorItemSchema — offset", () => {
	it("offset est optionnel et absent par défaut", () => {
		expect(decorItemSchema.parse({ kind: "columnRule" })).not.toHaveProperty("offset");
	});

	it("accepte un décalage horizontal dans [-48, 48], négatif = vers la gauche", () => {
		expect(decorItemSchema.parse({ kind: "columnRule", offset: -12 }).offset).toBe(-12);
		expect(decorItemSchema.safeParse({ kind: "columnRule", offset: 48 }).success).toBe(true);
		expect(decorItemSchema.safeParse({ kind: "columnRule", offset: -49 }).success).toBe(false);
		expect(decorItemSchema.safeParse({ kind: "columnRule", offset: 49 }).success).toBe(false);
	});
});

describe("decorItemSchema — padTop", () => {
	it("padTop est optionnel et borné à [0, 96] px", () => {
		expect(decorItemSchema.parse({ kind: "svgShape", shape: "rounded-panel" })).not.toHaveProperty(
			"padTop",
		);
		expect(decorItemSchema.parse({ kind: "columnRule", padTop: 24 }).padTop).toBe(24);
		expect(decorItemSchema.safeParse({ kind: "columnRule", padTop: -1 }).success).toBe(false);
		expect(decorItemSchema.safeParse({ kind: "columnRule", padTop: 97 }).success).toBe(false);
	});
});

describe("templateLayoutSchema — fitContent", () => {
	const withDecor = (decor: Record<string, unknown>) =>
		templateLayoutSchema.safeParse({ ...legacyLayout(), decor: [decor] });
	const panel = { kind: "svgShape", shape: "rounded-panel", zone: "sidebar", fitContent: true };

	it("accepté sur une forme svgShape de la sidebar", () => {
		expect(withDecor(panel).success).toBe(true);
	});

	it("refusé hors sidebar ou sur un autre type de décor", () => {
		expect(withDecor({ ...panel, zone: "main" }).success).toBe(false);
		expect(withDecor({ kind: "columnRule", zone: "sidebar", fitContent: true }).success).toBe(
			false,
		);
	});
});

describe("decorItemSchema — size et growWithMargin", () => {
	it("size est optionnel : sans valeur, le type de décor applique la sienne", () => {
		expect(decorItemSchema.parse({ kind: "cornerTriangle" })).not.toHaveProperty("size");
	});

	it("size en px dans [1, 1000]", () => {
		expect(decorItemSchema.parse({ kind: "cornerTriangle", size: 270 }).size).toBe(270);
		expect(decorItemSchema.safeParse({ kind: "cornerTriangle", size: 1000 }).success).toBe(true);
		expect(decorItemSchema.safeParse({ kind: "cornerTriangle", size: 0 }).success).toBe(false);
		expect(decorItemSchema.safeParse({ kind: "cornerTriangle", size: 1001 }).success).toBe(false);
	});

	it("refuse les anciennes tailles « sm / md / lg »", () => {
		expect(decorItemSchema.safeParse({ kind: "cornerTriangle", size: "md" }).success).toBe(false);
	});

	it("growWithMargin est un booléen optionnel", () => {
		expect(decorItemSchema.parse({ kind: "cornerTriangle" })).not.toHaveProperty("growWithMargin");
		expect(
			decorItemSchema.parse({ kind: "cornerTriangle", growWithMargin: true }).growWithMargin,
		).toBe(true);
		expect(
			decorItemSchema.safeParse({ kind: "cornerTriangle", growWithMargin: "oui" }).success,
		).toBe(false);
	});
});

describe("footerBand, photo en losange et bordure de photo", () => {
	it("footerBand est un type de décor valide", () => {
		expect(decorItemSchema.safeParse({ kind: "footerBand", anchor: "bottom" }).success).toBe(true);
	});

	it("stylePhoto accepte `diamond` et `bubble`, refuse une forme inconnue", () => {
		expect(templateLayoutSchema.parse({ ...legacyLayout(), stylePhoto: "bubble" }).stylePhoto).toBe(
			"bubble",
		);
		expect(
			templateLayoutSchema.parse({ ...legacyLayout(), stylePhoto: "diamond" }).stylePhoto,
		).toBe("diamond");
		expect(
			templateLayoutSchema.safeParse({ ...legacyLayout(), stylePhoto: "hexagon" }).success,
		).toBe(false);
	});

	it("photoBorder est optionnel ; défauts primaryColor / 3 px ; borne 1 à 24 px", () => {
		expect(templateLayoutSchema.parse(legacyLayout())).not.toHaveProperty("photoBorder");
		expect(templateLayoutSchema.parse({ ...legacyLayout(), photoBorder: {} }).photoBorder).toEqual({
			color: "primaryColor",
			width: 3,
		});
		for (const width of [0, 25]) {
			expect(
				templateLayoutSchema.safeParse({ ...legacyLayout(), photoBorder: { width } }).success,
			).toBe(false);
		}
		expect(
			templateLayoutSchema.safeParse({ ...legacyLayout(), photoBorder: { color: "#fff" } }).success,
		).toBe(false);
	});
});

describe("descriptionInHeader", () => {
	it("faux par défaut (un layout existant ne change pas)", () => {
		expect(templateLayoutSchema.parse(legacyLayout()).descriptionInHeader).toBe(false);
	});

	it("accepte vrai, refuse une valeur non booléenne", () => {
		expect(
			templateLayoutSchema.parse({ ...legacyLayout(), descriptionInHeader: true })
				.descriptionInHeader,
		).toBe(true);
		expect(
			templateLayoutSchema.safeParse({ ...legacyLayout(), descriptionInHeader: "oui" }).success,
		).toBe(false);
	});
});

describe("contactsStyle", () => {
	it("inline par défaut (un layout existant ne change pas)", () => {
		expect(templateLayoutSchema.parse(legacyLayout()).contactsStyle).toBe("inline");
	});

	it("accepte labeled, refuse une autre valeur", () => {
		expect(
			templateLayoutSchema.parse({ ...legacyLayout(), contactsStyle: "labeled" }).contactsStyle,
		).toBe("labeled");
		expect(
			templateLayoutSchema.safeParse({ ...legacyLayout(), contactsStyle: "grid" }).success,
		).toBe(false);
	});
});

describe("titleSection.letterSpacing", () => {
	const titleWith = (extra: Record<string, unknown>) => ({
		...legacyLayout(),
		titleSection: { ...legacyLayout().titleSection, ...extra },
	});

	it("normal par défaut (les titres existants ne changent pas)", () => {
		const { letterSpacing: _removed, ...titleSection } = legacyLayout().titleSection;
		const parsed = templateLayoutSchema.parse({ ...legacyLayout(), titleSection });
		expect(parsed.titleSection.letterSpacing).toBe("normal");
	});

	it("accepte wide, refuse une autre valeur", () => {
		expect(
			templateLayoutSchema.parse(titleWith({ letterSpacing: "wide" })).titleSection.letterSpacing,
		).toBe("wide");
		expect(templateLayoutSchema.safeParse(titleWith({ letterSpacing: "huge" })).success).toBe(
			false,
		);
	});
});
