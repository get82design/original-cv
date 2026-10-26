import { describe, expect, it } from "vitest";
import {
	CV_SIGNATURE_MAX_FOOTPRINT_PX,
	CV_SIGNATURE_VARIANTS,
	cvSignatureStyle,
	resolveMentionColor,
	resolveSignatureVariant,
} from "@/features/cv-editor/utils/cvSignatureVariants";

const TEAL = { name: "teal", primary: "-600" };

describe("CV_SIGNATURE_VARIANTS", () => {
	it("expose 3 variantes aux ids uniques", () => {
		const ids = CV_SIGNATURE_VARIANTS.map((v) => v.id);
		expect(ids).toEqual(["minimal", "band", "corners"]);
		expect(new Set(ids).size).toBe(ids.length);
	});
});

describe("resolveSignatureVariant", () => {
	it("bas de page libre : l'habillage choisi est conservé", () => {
		expect(resolveSignatureVariant("minimal", false)).toBe("minimal");
		expect(resolveSignatureVariant("band", false)).toBe("band");
		expect(resolveSignatureVariant("corners", false)).toBe("corners");
	});

	it("bas de page occupé par un décor du template : toujours minimal", () => {
		expect(resolveSignatureVariant("band", true)).toBe("minimal");
		expect(resolveSignatureVariant("corners", true)).toBe("minimal");
		expect(resolveSignatureVariant("minimal", true)).toBe("minimal");
	});
});

describe("cvSignatureStyle", () => {
	it("minimal : aucun décor, texte noir", () => {
		const style = cvSignatureStyle("minimal", TEAL);
		expect(style.decoration).toBe("none");
		expect(style.decorationHeight).toBe(0);
		expect(style.textColor).toBe("#1d1d1b");
	});

	it("band : bande en 200 et texte noir imposé", () => {
		const style = cvSignatureStyle("band", TEAL);
		expect(style.decoration).toBe("band");
		expect(style.tintLight).toBe("var(--teal-200)");
		expect(style.textColor).toBe("#1d1d1b");
		// La ligne est centrée dans la bande : même hauteur, pas de décalage.
		expect(style.rowBottom).toBe(0);
		expect(style.rowHeight).toBe(style.decorationHeight);
	});

	it("corners : triangles en 600 / 300, ligne plus basse dans la zone centrale", () => {
		const style = cvSignatureStyle("corners", TEAL);
		expect(style.decoration).toBe("corners");
		expect(style.tintDeep).toBe("var(--teal-600)");
		expect(style.tintLight).toBe("var(--teal-300)");
		expect(style.textColor).toBe("#1d1d1b");
		// Triangles plus hauts que la ligne : le texte reste dans l'espace blanc central.
		expect(style.decorationHeight).toBeGreaterThan(style.rowBottom + style.rowHeight);
	});

	it("texte noir sur les 3 variantes", () => {
		for (const variant of CV_SIGNATURE_VARIANTS) {
			expect(cvSignatureStyle(variant.id, TEAL).textColor).toBe("#1d1d1b");
		}
	});

	it("respecte la nuance principale choisie dans le layout", () => {
		expect(cvSignatureStyle("corners", { name: "rose", primary: "-500" }).tintDeep).toBe(
			"var(--rose-500)",
		);
	});

	it("retombe sur le gris sans couleur primaire ou en noir", () => {
		for (const primary of [null, undefined, { name: "black", primary: "-600" }]) {
			const style = cvSignatureStyle("corners", primary);
			expect(style.tintDeep).toBe("var(--gray-700)");
			expect(style.tintLight).toBe("var(--gray-300)");
		}
	});

	it("aucune variante ne dépasse la réserve bas de page", () => {
		for (const variant of CV_SIGNATURE_VARIANTS) {
			const style = cvSignatureStyle(variant.id, TEAL);
			const footprint = Math.max(style.decorationHeight, style.rowBottom + style.rowHeight);
			expect(footprint).toBeLessThanOrEqual(CV_SIGNATURE_MAX_FOOTPRINT_PX);
		}
	});
});

describe("resolveMentionColor", () => {
	const dark = {
		decoration: "none",
		pageLayout: "TwoColumnSideBar",
		sidebarSide: "left",
		sidebarFg: "white",
	} as const;

	it("sidebar sombre à gauche, habillage sobre : mention blanche", () => {
		expect(resolveMentionColor(dark)).toBe("#ffffff");
		expect(resolveMentionColor({ ...dark, pageLayout: "TwoColumnCenter" })).toBe("#ffffff");
		// sidebarSide absent = à gauche
		expect(resolveMentionColor({ ...dark, sidebarSide: undefined })).toBe("#ffffff");
	});

	it("sidebar claire (fg noir) ou sans thème : noir d'impression", () => {
		expect(resolveMentionColor({ ...dark, sidebarFg: "black" })).toBe("#1d1d1b");
		expect(resolveMentionColor({ ...dark, sidebarFg: null })).toBe("#1d1d1b");
	});

	it("sidebar à droite : la mention (à gauche) est sur le main, donc noir", () => {
		expect(resolveMentionColor({ ...dark, sidebarSide: "right" })).toBe("#1d1d1b");
	});

	it("1 colonne : noir", () => {
		expect(resolveMentionColor({ ...dark, pageLayout: "OneColumnModel" })).toBe("#1d1d1b");
		expect(resolveMentionColor({ ...dark, pageLayout: undefined })).toBe("#1d1d1b");
	});

	it("habillage « Bande » ou « Angles » : fond clair sous la ligne, donc noir", () => {
		expect(resolveMentionColor({ ...dark, decoration: "band" })).toBe("#1d1d1b");
		expect(resolveMentionColor({ ...dark, decoration: "corners" })).toBe("#1d1d1b");
	});
});
