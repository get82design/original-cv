import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
	buildSectionSplits,
	type MeasuredPart,
	sameSplits,
} from "@/features/cv-editor/component/kit-dnd/shared/useSectionSplits";

const part = (over: Partial<MeasuredPart> = {}): MeasuredPart => ({
	id: "section-experience",
	isContinuation: false,
	lead: 40,
	trail: 8,
	stacked: true,
	items: [
		{ top: 40, height: 100 },
		{ top: 150, height: 80 },
	],
	...over,
});

describe("buildSectionSplits", () => {
	it("mesure une section entière", () => {
		expect(buildSectionSplits([part()], new Map()).get("section-experience")).toEqual({
			lead: 40,
			leadNext: 40,
			gap: 10,
			trail: 8,
			items: [100, 80],
		});
	});

	it("réunit les morceaux de plusieurs pages, sans compter l'écart entre pages", () => {
		const next = part({
			isContinuation: true,
			lead: 4,
			items: [
				{ top: 1500, height: 60 },
				{ top: 1570, height: 50 },
			],
		});
		expect(buildSectionSplits([part(), next], new Map()).get("section-experience")).toEqual({
			lead: 40,
			leadNext: 4,
			gap: 10,
			trail: 8,
			items: [100, 80, 60, 50],
		});
	});

	it("garde les mesures connues quand elles ne sont plus visibles", () => {
		const known = new Map([
			["section-experience", { lead: 40, leadNext: 4, gap: 10, trail: 8, items: [100, 80] }],
		]);
		const single = part({ items: [{ top: 40, height: 100 }] });
		expect(buildSectionSplits([single], known).get("section-experience")).toMatchObject({
			leadNext: 4,
			gap: 10,
		});
	});

	it("ignore les sections en grille et celles sans élément découpable", () => {
		const splits = buildSectionSplits(
			[part({ stacked: false }), part({ id: "section-tag", items: [] })],
			new Map(),
		);
		expect(splits.size).toBe(0);
	});
});

describe("sameSplits", () => {
	const base = buildSectionSplits([part()], new Map());

	it("tolère 1 px, pas un vrai changement ni un élément en plus", () => {
		const items = part().items;
		const first = items[0]!;
		const resized = (height: number) =>
			buildSectionSplits([part({ items: [{ ...first, height }, items[1]!] })], base);
		expect(sameSplits(base, resized(101))).toBe(true);
		expect(sameSplits(base, resized(130))).toBe(false);
		const added = part({ items: [...items, { top: 240, height: 50 }] });
		expect(sameSplits(base, buildSectionSplits([added], base))).toBe(false);
		expect(sameSplits(base, new Map())).toBe(false);
	});
});

describe("listes découpables", () => {
	/** Un élément marqué mais jamais filtré serait affiché en double sur chaque page. */
	it("chaque liste marquée filtre ses éléments et n'affiche « Ajouter » qu'à la fin", () => {
		const dir = join(process.cwd(), "src/features/cv-editor/component/template/components");
		const marked = readdirSync(dir, { recursive: true, encoding: "utf8" })
			.filter((f) => f.endsWith(".tsx"))
			.map((f) => ({ f, code: readFileSync(join(dir, f), "utf8") }))
			.filter(({ code }) => code.includes("data-cv-split-item"));
		expect(marked).toHaveLength(10);
		for (const { f, code } of marked) {
			expect([f, code.includes("sectionPart.has(index)")]).toEqual([f, true]);
			expect([f, code.includes("sectionPart.isLast")]).toEqual([f, true]);
		}
	});
});
