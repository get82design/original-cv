import { describe, expect, it } from "vitest";
import {
	mergeHeights,
	nextStableHeight,
} from "@/features/cv-editor/component/kit-dnd/shared/useElementHeights";

describe("nextStableHeight", () => {
	it("accepte la première mesure", () => {
		expect(nextStableHeight(undefined, 140.4)).toBe(140);
	});

	it("ignore une mesure identique après round", () => {
		expect(nextStableHeight(140, 140.4)).toBeNull();
	});

	it("ignore une oscillation de 1px (anti-boucle ResizeObserver)", () => {
		expect(nextStableHeight(150, 151)).toBeNull();
		expect(nextStableHeight(151, 150.2)).toBeNull();
	});

	it("accepte un vrai changement de hauteur", () => {
		expect(nextStableHeight(140, 180)).toBe(180);
		expect(nextStableHeight(200, 100)).toBe(100);
	});
});

describe("mergeHeights", () => {
	it("rend la même Map quand rien ne change", () => {
		const prev = new Map([["a", 135]]);
		expect(mergeHeights(prev, new Map([["a", 135]]))).toBe(prev);
	});

	it("une correction arrivée avant le rendu n'est pas perdue", () => {
		// 135 connu, puis 52 mesuré et appliqué, puis 135 de nouveau avant tout rendu
		const known = mergeHeights(new Map([["a", 135]]), new Map([["a", 52]]));
		const next = nextStableHeight(known.get("a"), 135);
		expect(next).toBe(135);
		expect(mergeHeights(known, new Map([["a", 135]])).get("a")).toBe(135);
	});
});
