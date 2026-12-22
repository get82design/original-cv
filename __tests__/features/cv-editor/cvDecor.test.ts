import { DndContext } from "@dnd-kit/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ColumnDropZone } from "@/features/cv-editor/component/kit-dnd/shared/ColumnDropZone";
import { CvDecorLayer } from "@/features/cv-editor/component/kit-dnd/shared/decor/CvDecorLayer";
import { SVG_SHAPE_CATALOG } from "@/features/cv-editor/component/kit-dnd/shared/decor/svgShapeCatalog";
import { SIDEBAR_FOOTER_HEIGHT_PX } from "@/features/cv-editor/component/kit-dnd/shared/SidebarFooterShape";
import {
	cornerTrianglePoints,
	decorColorVar,
	decorOccupiesBottom,
	decorPadTopPx,
	decorPadTopReserve,
	decorReservePx,
	decorSizeCss,
	decorSizePx,
	decorsForZone,
	effectiveDecor,
	isFrontDecor,
	resolveDecorsForPage,
	SIDEBAR_ARC_FOOTER_HEIGHT_PX,
} from "@/features/cv-editor/utils/cvDecor";
import { CV_PAGE_PAD_PX } from "@/features/cv-editor/utils/cvPage";
import { decorItemSchema } from "@/services/schemas/cvTemplate.schema";

const item = (partial: Record<string, unknown>) =>
	decorItemSchema.parse({ kind: "cornerTriangle", ...partial });

describe("resolveDecorsForPage", () => {
	const all = item({ pages: "all" });
	const first = item({ pages: "first", anchor: "top-left" });
	const last = item({ pages: "last", anchor: "bottom-right" });
	const decor = [all, first, last];

	it("1 page : first, last et all s'appliquent tous", () => {
		expect(resolveDecorsForPage(decor, 0, 1)).toEqual([all, first, last]);
	});

	it("2 pages : page 1 = all + first, page 2 = all + last", () => {
		expect(resolveDecorsForPage(decor, 0, 2)).toEqual([all, first]);
		expect(resolveDecorsForPage(decor, 1, 2)).toEqual([all, last]);
	});

	it("3 pages : la page du milieu n'a que les décors `all`", () => {
		expect(resolveDecorsForPage(decor, 1, 3)).toEqual([all]);
		expect(resolveDecorsForPage(decor, 2, 3)).toEqual([all, last]);
	});

	it("pageCount invalide (0) : traité comme 1 page", () => {
		expect(resolveDecorsForPage(decor, 0, 0)).toEqual([all, first, last]);
	});

	it("liste vide : rien", () => {
		expect(resolveDecorsForPage([], 0, 2)).toEqual([]);
	});
});

describe("decorsForZone", () => {
	it("garde les décors de la zone demandée", () => {
		const page = item({ zone: "page" });
		const sidebar = item({ zone: "sidebar" });
		const main = item({ zone: "main" });
		expect(decorsForZone([page, sidebar, main], "sidebar")).toEqual([sidebar]);
		expect(decorsForZone([page, sidebar, main], "page")).toEqual([page]);
		expect(decorsForZone([], "main")).toEqual([]);
	});
});

describe("effectiveDecor", () => {
	it("sans decor ni sidebarFooter : liste vide", () => {
		expect(effectiveDecor({})).toEqual([]);
		expect(effectiveDecor(null)).toEqual([]);
		expect(effectiveDecor(undefined)).toEqual([]);
	});

	it("sidebarFooter true : converti en sidebarArcFooter (sidebar, dernière page)", () => {
		expect(effectiveDecor({ sidebarFooter: true })).toEqual([
			{
				kind: "sidebarArcFooter",
				zone: "sidebar",
				pages: "last",
				anchor: "bottom",
				color: "primaryColor",
				opacity: 1,
			},
		]);
	});

	it("sidebarFooter false : rien ajouté", () => {
		expect(effectiveDecor({ sidebarFooter: false, decor: [] })).toEqual([]);
	});

	it("conserve les décors existants et ne duplique pas un sidebarArcFooter déjà décrit", () => {
		const triangle = item({});
		const arc = item({ kind: "sidebarArcFooter", zone: "sidebar", pages: "last" });
		expect(effectiveDecor({ decor: [triangle], sidebarFooter: true })).toHaveLength(2);
		expect(effectiveDecor({ decor: [triangle, arc], sidebarFooter: true })).toEqual([
			triangle,
			arc,
		]);
	});
});

describe("decorReservePx", () => {
	it("sidebarArcFooter réserve la hauteur du pied dans la sidebar seulement", () => {
		const decor = effectiveDecor({ sidebarFooter: true });
		expect(decorReservePx(decor, "sidebar")).toBe(SIDEBAR_ARC_FOOTER_HEIGHT_PX);
		expect(decorReservePx(decor, "main")).toBe(0);
	});

	it("la constante reste alignée sur le composant existant", () => {
		expect(SIDEBAR_ARC_FOOTER_HEIGHT_PX).toBe(SIDEBAR_FOOTER_HEIGHT_PX);
	});

	it("triangle de coin et trait de colonne ne réservent rien", () => {
		const decor = [item({ zone: "sidebar" }), item({ kind: "columnRule", zone: "main" })];
		expect(decorReservePx(decor, "sidebar")).toBe(0);
		expect(decorReservePx(decor, "main")).toBe(0);
	});

	it("aucun décor : 0", () => {
		expect(decorReservePx([], "sidebar")).toBe(0);
	});
});

describe("decorPadTopPx", () => {
	it("prend le plus grand padTop, 0 sans décor ni padTop", () => {
		expect(decorPadTopPx([item({ padTop: 12 }), item({ padTop: 24 }), item({})])).toBe(24);
		expect(decorPadTopPx([item({})])).toBe(0);
		expect(decorPadTopPx([])).toBe(0);
	});
});

describe("decorPadTopReserve", () => {
	it("décor de première page : tout va sur la première page, rien sur les autres", () => {
		const decor = [item({ zone: "sidebar", pages: "first", padTop: 24 })];
		expect(decorPadTopReserve(decor, "sidebar")).toEqual({ everyPage: 0, firstPageExtra: 24 });
		expect(decorPadTopReserve(decor, "main")).toEqual({ everyPage: 0, firstPageExtra: 0 });
	});

	it("décor all / last : réservé sur chaque page, sans double compte en première page", () => {
		const all = [item({ zone: "main", pages: "all", padTop: 16 })];
		expect(decorPadTopReserve(all, "main")).toEqual({ everyPage: 16, firstPageExtra: 0 });
		const last = [item({ zone: "main", pages: "last", padTop: 16 })];
		expect(decorPadTopReserve(last, "main")).toEqual({ everyPage: 16, firstPageExtra: 0 });
	});

	it("première page plus haute que les autres : seul l'écart s'ajoute au header", () => {
		const decor = [
			item({ zone: "sidebar", pages: "all", padTop: 10 }),
			item({ zone: "sidebar", pages: "first", padTop: 30 }),
		];
		expect(decorPadTopReserve(decor, "sidebar")).toEqual({ everyPage: 10, firstPageExtra: 20 });
	});
});

describe("ColumnDropZone — padTop", () => {
	const render = (decor: ReturnType<typeof item>[]) =>
		renderToStaticMarkup(
			createElement(
				DndContext,
				null,
				// biome-ignore lint/correctness/noChildrenProp: `children` est requis par le type des props
				createElement(ColumnDropZone, { column: 0, decor, children: "contenu" }),
			),
		);

	it("pose un espace de la hauteur demandée avant le contenu", () => {
		const html = render([item({ kind: "svgShape", shape: "rounded-panel", padTop: 24 })]);
		expect(html).toMatch(/<div aria-hidden="true" style="height:24px"><\/div>contenu/);
	});

	it("fitContent : la forme est rendue dans une couche autour du contenu, à toute la largeur de la colonne", () => {
		const html = render([
			item({
				kind: "svgShape",
				shape: "rounded-panel",
				zone: "sidebar",
				padTop: 24,
				fitContent: true,
			}),
		]);
		expect(html).toContain('<div class="relative">');
		expect(html).toContain("bottom:-24px");
		expect(html).toContain("left:calc(-1 * var(--page-pad))");
		// couche puis espace puis contenu, dans le même conteneur
		expect(html.indexOf("data-cv-decor")).toBeLessThan(html.indexOf("contenu"));
	});

	it("sans padTop : aucun espace ajouté", () => {
		expect(render([item({})])).not.toContain('<div aria-hidden="true" style="height:');
		expect(render([])).not.toContain('<div aria-hidden="true" style="height:');
	});
});

describe("CvDecorLayer — forme ajustée (fitContent)", () => {
	const renderShape = (partial: Record<string, unknown>) =>
		renderToStaticMarkup(
			createElement(CvDecorLayer, {
				decor: [
					item({
						kind: "svgShape",
						shape: "rounded-panel",
						zone: "sidebar",
						fitContent: true,
						...partial,
					}),
				],
				primaryColor: "orange-500",
			}),
		);

	it("découpe la forme en trois tranches : chapeau haut, bande étirée, chapeau bas", () => {
		const html = renderShape({});
		expect(html).toContain('viewBox="0 0 338 80"');
		expect(html).toContain('viewBox="0 80 338 540"');
		expect(html).toContain('viewBox="0 620 338 80"');
		// les chapeaux gardent leurs proportions, seule la bande du milieu s'étire
		expect(html).toContain("aspect-ratio:338 / 80");
		expect(html.match(/flex-1/g)).toHaveLength(1);
	});

	it("ancrée à droite : symétrie horizontale", () => {
		expect(renderShape({ anchor: "top-right" })).toContain("transform:scale(-1, 1)");
	});

	it("forme sans bande étirable : rien n'est rendu", () => {
		expect(renderShape({ shape: "wave-duo" })).not.toContain("<svg");
	});

	it("le panneau rounded-panel est étirable entre ses deux arrondis", () => {
		expect(SVG_SHAPE_CATALOG["rounded-panel"].stretchY).toEqual({ from: 80, to: 620 });
	});
});

describe("decorSizePx", () => {
	it("size en px : utilisé tel quel", () => {
		expect(decorSizePx({ kind: "cornerTriangle", size: 270 })).toBe(270);
		expect(decorSizePx({ kind: "columnRule", size: 5 })).toBe(5);
	});

	it("size absent : valeur par défaut du type (triangle 190, trait 3)", () => {
		expect(decorSizePx({ kind: "cornerTriangle" })).toBe(190);
		expect(decorSizePx({ kind: "columnRule" })).toBe(3);
	});

	it("type sans dimension propre : 0", () => {
		expect(decorSizePx({ kind: "sidebarArcFooter" })).toBe(0);
	});
});

describe("decorSizeCss", () => {
	it("sans growWithMargin : taille fixe en px", () => {
		expect(decorSizeCss({ kind: "cornerTriangle", size: 270 })).toBe("270px");
		expect(decorSizeCss({ kind: "cornerTriangle", size: 270, growWithMargin: false })).toBe(
			"270px",
		);
	});

	it("growWithMargin : la taille suit la marge de page (valeur pour la marge « sm » = 2rem)", () => {
		expect(decorSizeCss({ kind: "cornerTriangle", size: 270, growWithMargin: true })).toBe(
			"calc(270px + var(--page-pad) - 2rem)",
		);
	});

	it("la référence 2rem correspond bien à la marge « sm » de la page", () => {
		expect(CV_PAGE_PAD_PX.sm).toBe(32);
	});
});

describe("decorColorVar", () => {
	it("primaryColor sans nuance : couleur complète du CV", () => {
		expect(decorColorVar({ color: "primaryColor" }, "teal-600")).toBe("var(--teal-600)");
	});

	it("primaryColor avec nuance : garde la teinte, change la nuance", () => {
		expect(decorColorVar({ color: "primaryColor", shade: "-200" }, "teal-600")).toBe(
			"var(--teal-200)",
		);
	});

	it("primaryColor absente : repli gris", () => {
		expect(decorColorVar({ color: "primaryColor" }, null)).toBe("var(--gray-600)");
		expect(decorColorVar({ color: "primaryColor" }, undefined)).toBe("var(--gray-600)");
	});

	it("couleur principale noire ou blanche : pas de nuance", () => {
		expect(decorColorVar({ color: "primaryColor", shade: "-300" }, "black")).toBe("var(--black)");
		expect(decorColorVar({ color: "primaryColor", shade: "-300" }, "white")).toBe("var(--white)");
	});

	it("gris (-500 par défaut), noir et blanc", () => {
		expect(decorColorVar({ color: "gray" }, "teal-600")).toBe("var(--gray-500)");
		expect(decorColorVar({ color: "gray", shade: "-200" }, "teal-600")).toBe("var(--gray-200)");
		expect(decorColorVar({ color: "black" }, "teal-600")).toBe("var(--black)");
		expect(decorColorVar({ color: "white" }, "teal-600")).toBe("var(--white)");
	});
});

describe("decorOccupiesBottom", () => {
	it("triangle dans un coin bas ou pied de sidebar : le bas de page est occupé", () => {
		expect(decorOccupiesBottom([item({ anchor: "bottom-right" })])).toBe(true);
		expect(decorOccupiesBottom([item({ anchor: "bottom-left", zone: "sidebar" })])).toBe(true);
		expect(decorOccupiesBottom(effectiveDecor({ sidebarFooter: true }))).toBe(true);
	});

	it("triangle en haut, trait de colonne, aucun décor : le bas est libre", () => {
		expect(decorOccupiesBottom([item({ anchor: "top-left" })])).toBe(false);
		expect(decorOccupiesBottom([item({ kind: "columnRule", anchor: "right" })])).toBe(false);
		expect(decorOccupiesBottom([])).toBe(false);
	});

	it("un seul décor en bas suffit parmi plusieurs", () => {
		expect(
			decorOccupiesBottom([item({ anchor: "top-left" }), item({ anchor: "bottom-right" })]),
		).toBe(true);
	});
});

describe("cornerTrianglePoints", () => {
	it("angle droit dans le coin d'ancrage", () => {
		expect(cornerTrianglePoints("top-left", 10)).toBe("0,0 10,0 0,10");
		expect(cornerTrianglePoints("top-right", 10)).toBe("0,0 10,0 10,10");
		expect(cornerTrianglePoints("bottom-left", 10)).toBe("0,0 0,10 10,10");
		expect(cornerTrianglePoints("bottom-right", 10)).toBe("10,0 10,10 0,10");
	});

	it("ancrage qui n'est pas un coin : null", () => {
		expect(cornerTrianglePoints("top", 10)).toBeNull();
		expect(cornerTrianglePoints("left", 10)).toBeNull();
	});
});

describe("CvDecorLayer (rendu)", () => {
	const render = (decor: ReturnType<typeof item>[], columnBg?: string) =>
		renderToStaticMarkup(
			createElement(CvDecorLayer, { decor, primaryColor: "teal-600", columnBg }),
		);

	it("aucun décor : rien dans le DOM", () => {
		expect(render([])).toBe("");
	});

	it("couche masquée aux lecteurs d'écran, derrière le contenu et sans interaction", () => {
		const html = render([item({})]);
		expect(html).toContain("data-cv-decor");
		expect(html).toContain('aria-hidden="true"');
		expect(html).toContain("pointer-events-none");
		expect(html).toContain("z-index:-1");
	});

	it("triangle de coin : polygone dans la couleur du CV, collé au coin", () => {
		const html = render([item({ anchor: "bottom-right", size: 190 })]);
		expect(html).toContain("fill:var(--teal-600)");
		// viewBox 100 x 100 étiré à la taille CSS
		expect(html).toContain('points="100,0 100,100 0,100"');
		expect(html).toContain("width:190px");
		expect(html).toContain("height:190px");
		expect(html).toContain("bottom:0");
		expect(html).toContain("right:0");
	});

	it("triangle qui grandit avec la marge : taille en calc sur la variable de marge de page", () => {
		const html = render([item({ size: 270, growWithMargin: true })]);
		expect(html).toContain("width:calc(270px + var(--page-pad) - 2rem)");
		expect(html).toContain("height:calc(270px + var(--page-pad) - 2rem)");
	});

	it("triangle sur une ancre qui n'est pas un coin : rien n'est dessiné", () => {
		expect(render([item({ anchor: "top" })])).not.toContain("<polygon");
	});

	it("trait de colonne : épaisseur, couleur et côté", () => {
		const html = render([
			item({ kind: "columnRule", anchor: "right", color: "gray", shade: "-300" }),
		]);
		expect(html).toContain("right:0");
		expect(html).toContain("width:3px");
		expect(html).toContain("background:var(--gray-300)");
	});

	it("trait de colonne sans côté gauche / droite : rien n'est dessiné", () => {
		expect(render([item({ kind: "columnRule", anchor: "top-left" })])).not.toContain("width:3px");
	});

	it("pied de sidebar : repris du composant existant, creusé dans le fond de la colonne", () => {
		const html = render(
			[item({ kind: "sidebarArcFooter", zone: "sidebar", anchor: "bottom" })],
			"var(--teal-100)",
		);
		expect(html).toContain("data-cv-sidebar-footer");
		expect(html).toContain("background:var(--teal-100)");
	});
});

describe("CvDecorLayer — offset et débord", () => {
	const html = (decor: ReturnType<typeof item>[]) =>
		renderToStaticMarkup(createElement(CvDecorLayer, { decor, primaryColor: "teal-600" }));

	it("trait de colonne décalé : translateX de l'offset", () => {
		expect(html([item({ kind: "columnRule", anchor: "left", offset: -12 })])).toContain(
			"translateX(-12px)",
		);
	});

	it("trait sans offset : aucun décalage", () => {
		expect(html([item({ kind: "columnRule", anchor: "left" })])).not.toContain("translateX");
		expect(html([item({ kind: "columnRule", anchor: "left", offset: 0 })])).not.toContain(
			"translateX",
		);
	});

	it("la couche ne rogne plus son contenu (le trait peut déborder dans l'écart entre colonnes)", () => {
		expect(html([item({ kind: "columnRule", anchor: "left", offset: -12 })])).not.toContain(
			"overflow-hidden",
		);
	});
});

describe("footerBand", () => {
	const band = () => item({ kind: "footerBand", zone: "page", anchor: "bottom" });

	it("occupe le bas de page (la signature retombe sur le sobre)", () => {
		expect(decorOccupiesBottom([band()])).toBe(true);
	});

	it("est dessiné devant les fonds de colonne ; les autres décors restent derrière", () => {
		expect(isFrontDecor(band())).toBe(true);
		expect(isFrontDecor(item({}))).toBe(false);
		expect(isFrontDecor(item({ kind: "columnRule" }))).toBe(false);
		expect(isFrontDecor(item({ kind: "sidebarArcFooter" }))).toBe(false);
	});

	it("hauteur par défaut 14 px, ou `size`", () => {
		expect(decorSizePx(band())).toBe(14);
		expect(decorSizePx(item({ kind: "footerBand", size: 20 }))).toBe(20);
	});

	it("rendu : bandeau pleine largeur collé en bas, dans la couleur du CV", () => {
		const html = renderToStaticMarkup(
			createElement(CvDecorLayer, { decor: [band()], primaryColor: "yellow-600", front: true }),
		);
		expect(html).toContain("inset-x-0 bottom-0");
		expect(html).toContain("height:14px");
		expect(html).toContain("background:var(--yellow-600)");
	});

	it("couche `front` : devant le contenu (z-index 1) ; couche normale : derrière (-1)", () => {
		const render = (front: boolean) =>
			renderToStaticMarkup(
				createElement(CvDecorLayer, { decor: [band()], primaryColor: "yellow-600", front }),
			);
		expect(render(true)).toContain('data-cv-decor="front"');
		expect(render(true)).toContain("z-index:1");
		expect(render(false)).toContain('data-cv-decor="back"');
		expect(render(false)).toContain("z-index:-1");
	});
});
