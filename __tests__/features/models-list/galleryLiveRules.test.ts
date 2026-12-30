import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
	filterGalleryTemplates,
	GALLERY_MODIFICATIONS_MAX,
	type GalleryListQuery,
	isGalleryCardLive,
	isGalleryModificationsLocked,
	matchesGalleryAccess,
	shouldDeferGalleryListSwap,
	shouldProgressGalleryLive,
} from "@/features/models-list/galleryLiveRules";

describe("isGalleryModificationsLocked", () => {
	it("autorise jusqu’à la limite incluse", () => {
		expect(isGalleryModificationsLocked(0)).toBe(false);
		expect(isGalleryModificationsLocked(GALLERY_MODIFICATIONS_MAX)).toBe(false);
	});

	it("verrouille au-delà de la limite", () => {
		expect(isGalleryModificationsLocked(GALLERY_MODIFICATIONS_MAX + 1)).toBe(true);
	});
});

describe("matchesGalleryAccess", () => {
	it("« all » garde gratuits et premium", () => {
		expect(matchesGalleryAccess(true, "all")).toBe(true);
		expect(matchesGalleryAccess(false, "all")).toBe(true);
	});

	it("« free » ne garde que les gratuits", () => {
		expect(matchesGalleryAccess(false, "free")).toBe(true);
		expect(matchesGalleryAccess(true, "free")).toBe(false);
	});

	it("« premium » ne garde que les premium", () => {
		expect(matchesGalleryAccess(true, "premium")).toBe(true);
		expect(matchesGalleryAccess(false, "premium")).toBe(false);
	});
});

describe("filterGalleryTemplates", () => {
	const templates = [
		{ id: "a", styleCategory: "CLASSIC", isPremium: false, isFeatured: false },
		{ id: "b", styleCategory: "MODERN", isPremium: true, isFeatured: false },
		{ id: "c", styleCategory: "CLASSIC", isPremium: true, isFeatured: true },
	] as const;
	const all: GalleryListQuery = { styleFilter: "all", accessFilter: "all", selectionMode: false };
	const ids = (query: Partial<GalleryListQuery>, selected: string[] = []) =>
		filterGalleryTemplates(templates, { ...all, ...query }, new Set(selected)).map((t) => t.id);

	it("met « À la une » en tête et accepte une liste pas encore chargée", () => {
		expect(ids({})).toEqual(["c", "a", "b"]);
		expect(filterGalleryTemplates(undefined, all, new Set())).toEqual([]);
	});

	it("combine style et accès", () => {
		expect(ids({ styleFilter: "CLASSIC" })).toEqual(["c", "a"]);
		expect(ids({ styleFilter: "CLASSIC", accessFilter: "free" })).toEqual(["a"]);
	});

	it("cocher un modèle ne change la liste qu'en mode sélection (M1)", () => {
		expect(ids({}, ["b"])).toEqual(ids({}));
		expect(ids({ selectionMode: true }, ["b"])).toEqual(["b"]);
	});
});

describe("cartes de la galerie", () => {
	const source = readFileSync(
		join(process.cwd(), "src/features/models-list/ModelList.tsx"),
		"utf8",
	);

	it("les boutons au survol ne sont actifs que visibles, et le badge reste affiché (M3, M4)", () => {
		expect(source).toContain('className="pointer-events-none absolute inset-0 z-20');
		expect(source.match(/className=\{ACTION_LINK_CLASS\}/g)).toHaveLength(2);
		expect(source).toContain('className="opacity-100!"');
	});

	it("l'aperçu interactif pose les polices du modèle (M10)", () => {
		expect(source).toContain("...getCvTypographyVars(typography)");
	});
});

describe("isGalleryCardLive", () => {
	it("reste en PNG tant que rien n’est monté", () => {
		expect(isGalleryCardLive(0, 0)).toBe(false);
	});

	it("garde le live déjà monté (indépendamment du panneau)", () => {
		expect(isGalleryCardLive(0, 2)).toBe(true);
		expect(isGalleryCardLive(1, 2)).toBe(true);
		expect(isGalleryCardLive(2, 2)).toBe(false);
	});
});

describe("shouldProgressGalleryLive", () => {
	it("ne progresse pas si la session n’est pas armée", () => {
		expect(shouldProgressGalleryLive(false, 0, 9)).toBe(false);
	});

	it("progresse tant qu’il reste des cartes à monter", () => {
		expect(shouldProgressGalleryLive(true, 0, 9)).toBe(true);
		expect(shouldProgressGalleryLive(true, 8, 9)).toBe(true);
		expect(shouldProgressGalleryLive(true, 9, 9)).toBe(false);
	});
});

describe("shouldDeferGalleryListSwap", () => {
	it("ne diffère pas sans mini-CV montés", () => {
		expect(shouldDeferGalleryListSwap(0)).toBe(false);
	});

	it("diffère dès qu’au moins un mini-CV est monté", () => {
		expect(shouldDeferGalleryListSwap(1)).toBe(true);
	});
});
