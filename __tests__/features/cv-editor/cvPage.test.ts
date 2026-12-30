import { describe, expect, it } from "vitest";
import {
	cvDockLayout,
	cvEditorViewMode,
	cvPageContentHeight,
	cvPageScaleForWidth,
	packSectionsIntoPages,
	mergeTwoColumnPages,
	twoColumnPageKey,
	type SectionPart,
	type SectionSplit,
	CV_PAGE_HEIGHT,
	CV_PAGE_WIDTH,
	CV_PAGE_PAD_PX,
	CV_SIGNATURE_RESERVE_PX,
} from "@/features/cv-editor/utils/cvPage";

const whole = (id: string, overflow = false): SectionPart => ({ id, from: 0, to: null, overflow });

describe("cvPageContentHeight", () => {
	it("soustrait padding + signature", () => {
		expect(cvPageContentHeight("md")).toBe(
			CV_PAGE_HEIGHT - 2 * CV_PAGE_PAD_PX.md - CV_SIGNATURE_RESERVE_PX,
		);
	});
});

describe("packSectionsIntoPages", () => {
	it("met tout sur une page si ça tient", () => {
		const heights = new Map([
			["a", 100],
			["b", 100],
		]);
		const pages = packSectionsIntoPages({
			sectionIds: ["a", "b"],
			heights,
			headerHeight: 200,
			contentHeight: 1000,
		});
		expect(pages).toEqual([[whole("a"), whole("b")]]);
	});

	it("passe à la page 2 sans recompter le header", () => {
		const heights = new Map([
			["a", 400],
			["b", 400],
			["c", 400],
		]);
		// page1: header 200 + a 400 = 600 ; +b = 1000 > 900 → b page2 ; c page2
		const pages = packSectionsIntoPages({
			sectionIds: ["a", "b", "c"],
			heights,
			headerHeight: 200,
			contentHeight: 900,
		});
		expect(pages).toEqual([[whole("a")], [whole("b"), whole("c")]]);
	});

	it("une section trop haute, non découpable, est signalée", () => {
		const heights = new Map([["huge", 2000]]);
		const pages = packSectionsIntoPages({
			sectionIds: ["huge"],
			heights,
			headerHeight: 100,
			contentHeight: 800,
		});
		expect(pages).toEqual([[whole("huge", true)]]);
	});

	it("page 1 : une section qui tient sur une page vide n'est pas coupée sous le header", () => {
		const pages = packSectionsIntoPages({
			sectionIds: ["a"],
			heights: new Map([["a", 750]]),
			headerHeight: 100,
			contentHeight: 800,
		});
		expect(pages).toEqual([[], [whole("a")]]);
	});

	it("retourne une page vide sans sections", () => {
		expect(
			packSectionsIntoPages({
				sectionIds: [],
				heights: new Map(),
				headerHeight: 100,
				contentHeight: 800,
			}),
		).toEqual([[]]);
	});
});

describe("packSectionsIntoPages : section découpable", () => {
	// Titre 40, éléments de 100, espace 10, bas 10
	const split = (count: number, over: Partial<SectionSplit> = {}): SectionSplit => ({
		lead: 40,
		leadNext: 0,
		gap: 10,
		trail: 10,
		items: Array.from({ length: count }, () => 100),
		...over,
	});
	const pack = (
		splits: Record<string, SectionSplit>,
		over: Partial<Parameters<typeof packSectionsIntoPages>[0]> = {},
	) =>
		packSectionsIntoPages({
			sectionIds: Object.keys(splits),
			heights: new Map(),
			splits: new Map(Object.entries(splits)),
			headerHeight: 0,
			contentHeight: 500,
			...over,
		});

	it("reste entière si elle tient", () => {
		expect(pack({ exp: split(4) })).toEqual([[whole("exp")]]);
	});

	it("est coupée entre deux éléments, sans en perdre ni en répéter", () => {
		const pages = pack({ exp: split(14) }, { headerHeight: 200 });
		// p1 : 500 - 200 - 40 - 10 = 250 → 2 éléments ; ensuite 490 → 4 éléments par page
		expect(pages.map((p) => p.map(({ from, to }) => [from, to]))).toEqual([
			[[0, 2]],
			[[2, 6]],
			[[6, 10]],
			[[10, null]],
		]);
		expect(pages.flat().some((p) => p.overflow)).toBe(false);
	});

	it("remplit la page en cours au lieu de la laisser presque vide (E16)", () => {
		const pages = pack(
			{ exp: split(8) },
			{ sectionIds: ["intro", "exp"], heights: new Map([["intro", 100]]) },
		);
		expect(pages[0]).toEqual([whole("intro"), { id: "exp", from: 0, to: 3, overflow: false }]);
	});

	it("ne laisse pas le titre seul en bas de page", () => {
		const pages = pack(
			{ exp: split(2) },
			{ sectionIds: ["intro", "exp"], heights: new Map([["intro", 400]]) },
		);
		expect(pages).toEqual([[whole("intro")], [whole("exp")]]);
	});

	it("la section suivante continue sous la fin de la section coupée", () => {
		const pages = pack({ exp: split(6), edu: split(2) });
		expect(pages[1]?.map((p) => p.id)).toEqual(["exp", "edu"]);
	});

	it("un élément plus haut qu'une page est signalé, les autres sont conservés", () => {
		const pages = pack({ exp: split(3, { items: [100, 900, 100] }) });
		expect(pages).toEqual([
			[{ id: "exp", from: 0, to: 1, overflow: false }],
			[{ id: "exp", from: 1, to: 2, overflow: true }],
			[{ id: "exp", from: 2, to: null, overflow: false }],
		]);
	});

	it("couvre chaque élément une seule fois, quelles que soient les hauteurs", () => {
		for (let seed = 1; seed <= 200; seed++) {
			const count = 2 + (seed % 17);
			const items = Array.from({ length: count }, (_, i) => 20 + ((seed * 37 + i * 91) % 640));
			const parts = pack({ exp: split(count, { items }) }, { headerHeight: (seed * 13) % 450 })
				.flat()
				.map((p) => [p.from, p.to ?? count] as const);
			expect(parts[0]?.[0]).toBe(0);
			expect(parts.at(-1)?.[1]).toBe(count);
			for (let i = 1; i < parts.length; i++) expect(parts[i]?.[0]).toBe(parts[i - 1]?.[1]);
		}
	});
});

describe("mergeTwoColumnPages", () => {
	it("aligne sidebar et main sur le max de pages", () => {
		const [s1, s2, m1, m2] = ["s1", "s2", "m1", "m2"].map((id) => whole(id)) as [
			SectionPart,
			SectionPart,
			SectionPart,
			SectionPart,
		];
		expect(mergeTwoColumnPages([[s1], [s2]], [[m1, m2]])).toEqual([
			{ sidebar: [s1], main: [m1, m2] },
			{ sidebar: [s2], main: [] },
		]);
	});

	it("garantit au moins une page", () => {
		expect(mergeTwoColumnPages([[]], [[]])).toEqual([{ sidebar: [], main: [] }]);
	});
});

describe("twoColumnPageKey", () => {
	it("dérive une clé du contenu des colonnes", () => {
		expect(twoColumnPageKey({ sidebar: [whole("s1")], main: [whole("m1"), whole("m2")] })).toBe(
			"2col-s1__m1+m2",
		);
	});

	it("reste stable pour une page vide", () => {
		expect(twoColumnPageKey({ sidebar: [], main: [] })).toBe("2col-____");
	});

	it("distingue deux pages portant la suite de la même section", () => {
		const page = (from: number) => ({ sidebar: [], main: [{ ...whole("exp"), from }] });
		expect(twoColumnPageKey(page(3))).not.toBe(twoColumnPageKey(page(6)));
	});
});

describe("cvPageScaleForWidth", () => {
	it("réduit la feuille pour tenir dans un écran mobile", () => {
		expect(cvPageScaleForWidth(CV_PAGE_WIDTH / 2)).toBeCloseTo(0.5);
		expect(cvPageScaleForWidth(390)).toBeCloseTo(390 / CV_PAGE_WIDTH);
	});

	it("n'agrandit jamais la feuille", () => {
		expect(cvPageScaleForWidth(CV_PAGE_WIDTH)).toBe(1);
		expect(cvPageScaleForWidth(2000)).toBe(1);
	});

	it("retombe sur 1 si la largeur est inconnue ou invalide", () => {
		expect(cvPageScaleForWidth(0)).toBe(1);
		expect(cvPageScaleForWidth(-10)).toBe(1);
		expect(cvPageScaleForWidth(Number.NaN)).toBe(1);
	});
});

describe("cvDockLayout", () => {
	// Géométrie de l'éditeur : marge interne 16, barre latérale 80, barre de défilement au plus 17.
	const gap = (viewport: number, withNavBar: boolean) => {
		const dock = cvDockLayout({ isXl: viewport >= 1440, isWide: viewport >= 1536, withNavBar });
		const columnLeft = 16 + (withNavBar ? 80 : 0);
		const column = dock.compact ? CV_PAGE_WIDTH : viewport - (dock.width + 80);
		const pageRight = columnLeft + (column + CV_PAGE_WIDTH) / 2;
		return viewport - 17 - dock.right - dock.width - pageRight;
	};

	it("dès 1440 px, le dock ne recouvre jamais la feuille, connecté ou non", () => {
		for (let viewport = 1440; viewport <= 2000; viewport++) {
			expect(gap(viewport, true), `connecté, ${viewport} px`).toBeGreaterThanOrEqual(0);
			expect(gap(viewport, false), `visiteur, ${viewport} px`).toBeGreaterThanOrEqual(0);
		}
	});

	it("dock normal hors de la plage étroite, sans barre latérale ou quand il est repliable", () => {
		const normal = { compact: false, width: 400, right: 16 };
		expect(cvDockLayout({ isXl: true, isWide: true, withNavBar: true })).toEqual(normal);
		expect(cvDockLayout({ isXl: true, isWide: false, withNavBar: false })).toEqual(normal);
		expect(cvDockLayout({ isXl: false, isWide: false, withNavBar: true })).toEqual(normal);
	});
});

describe("cvEditorViewMode", () => {
	const mode = (isMd: boolean, isLg: boolean, isXl: boolean, dockOpen = false) =>
		cvEditorViewMode({ isMd, isLg, isXl, dockOpen });

	it("< md : mode mobile avec panneau de réglages sticky, pas de dock", () => {
		expect(mode(false, false, false)).toEqual({
			mobile: true,
			mobilePanel: true,
			dockCollapsible: false,
			dockVisible: false,
		});
	});

	it("md (< lg) : mode mobile sans panneau sticky (feuille de réglages seule)", () => {
		const m = mode(true, false, false);
		expect(m.mobile).toBe(true);
		expect(m.mobilePanel).toBe(false);
		expect(m.dockVisible).toBe(false);
	});

	it("lg (< xl) : desktop, dock repliable fermé par défaut", () => {
		const m = mode(true, true, false);
		expect(m.mobile).toBe(false);
		expect(m.mobilePanel).toBe(false);
		expect(m.dockCollapsible).toBe(true);
		expect(m.dockVisible).toBe(false);
	});

	it("lg : le dock s’affiche une fois ouvert", () => {
		expect(mode(true, true, false, true).dockVisible).toBe(true);
	});

	it("xl : dock toujours ouvert et non repliable, même si dockOpen est faux", () => {
		const m = mode(true, true, true, false);
		expect(m.dockCollapsible).toBe(false);
		expect(m.dockVisible).toBe(true);
	});

	it("mobile : dockOpen ne fait jamais apparaître le dock", () => {
		expect(mode(true, false, false, true).dockVisible).toBe(false);
	});
});
