import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { ColumnDropZone } from "@/features/cv-editor/component/kit-dnd/shared/ColumnDropZone";
import { CvPageShell } from "@/features/cv-editor/component/kit-dnd/shared/CvPageShell";
import { useCvDecor } from "@/features/cv-editor/component/kit-dnd/shared/useCvDecor";
import type { DecorZone } from "@/features/cv-editor/utils/cvDecor";
import { decorItemSchema } from "@/services/schemas/cvTemplate.schema";

const item = (partial: Record<string, unknown>) =>
	decorItemSchema.parse({ kind: "cornerTriangle", ...partial });

type LayoutValues = { decor?: unknown[]; sidebarFooter?: boolean };

/** Rend la sortie de `useCvDecor` pour un layout donné (le hook lit le formulaire du CV). */
function probe(layout: LayoutValues, pageIndex: number, pageCount: number, zone: DecorZone) {
	const Probe = () => {
		const decor = useCvDecor();
		return createElement(
			"pre",
			null,
			JSON.stringify({
				sidebarReservePx: decor.sidebarReservePx,
				mainReservePx: decor.mainReservePx,
				kinds: decor.forPage(pageIndex, pageCount, zone).map((d) => d.kind),
			}),
		);
	};
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({ defaultValues: { layoutGeneral: { layout } } });
		return createElement(FormProvider, { ...methods, children });
	};
	const html = renderToStaticMarkup(createElement(Wrapper, null, createElement(Probe)));
	return JSON.parse(html.replace(/^<pre>|<\/pre>$/g, "").replaceAll("&quot;", '"')) as {
		sidebarReservePx: number;
		mainReservePx: number;
		kinds: string[];
	};
}

describe("useCvDecor", () => {
	it("layout sans décor : aucune réserve, aucun décor", () => {
		expect(probe({}, 0, 1, "page")).toEqual({ sidebarReservePx: 0, mainReservePx: 0, kinds: [] });
	});

	it("Seville (sidebarFooter) : réserve 96 px dans la sidebar et pied sur la dernière page seulement", () => {
		const layout = { sidebarFooter: true };
		expect(probe(layout, 0, 2, "sidebar")).toMatchObject({ sidebarReservePx: 96, kinds: [] });
		expect(probe(layout, 1, 2, "sidebar")).toMatchObject({
			sidebarReservePx: 96,
			mainReservePx: 0,
			kinds: ["sidebarArcFooter"],
		});
		expect(probe(layout, 0, 1, "sidebar").kinds).toEqual(["sidebarArcFooter"]);
	});

	it("décors par zone et par page", () => {
		const layout = {
			decor: [
				item({ kind: "cornerTriangle", zone: "sidebar", pages: "first" }),
				item({ kind: "columnRule", zone: "main", anchor: "left" }),
				item({ kind: "cornerTriangle", zone: "page", anchor: "bottom-right" }),
			],
		};
		expect(probe(layout, 0, 2, "sidebar").kinds).toEqual(["cornerTriangle"]);
		expect(probe(layout, 1, 2, "sidebar").kinds).toEqual([]);
		expect(probe(layout, 1, 2, "main").kinds).toEqual(["columnRule"]);
		expect(probe(layout, 1, 2, "page").kinds).toEqual(["cornerTriangle"]);
	});
});

describe("CvPageShell et ColumnDropZone avec décors", () => {
	const renderShell = (pageDecor: ReturnType<typeof item>[]) =>
		renderToStaticMarkup(
			createElement(CvPageShell, {
				pageIndex: 0,
				paddingClass: "",
				pagePad: "2rem",
				background: "#fff",
				showSignature: false,
				pageDecor,
				primaryColor: "teal-600",
				// biome-ignore lint/correctness/noChildrenProp: createElement dans un .ts, children est un prop requis
				children: createElement("p", null, "contenu"),
			}),
		);

	const renderColumn = (decor: ReturnType<typeof item>[]) =>
		renderToStaticMarkup(
			createElement(ColumnDropZone, {
				column: 0,
				className: "col-span-3",
				decor,
				primaryColor: "teal-600",
				// biome-ignore lint/correctness/noChildrenProp: createElement dans un .ts, children est un prop requis
				children: createElement("p", null, "contenu"),
			}),
		);

	it("page sans décor : pas d'isolate, pas de couche", () => {
		const html = renderShell([]);
		expect(html).not.toContain("isolate");
		expect(html).not.toContain("data-cv-decor");
		expect(html).toContain("contenu");
	});

	it("page avec décor : contexte d'empilement et couche posée avant le contenu", () => {
		const html = renderShell([item({ anchor: "bottom-right" })]);
		expect(html).toContain("isolate");
		expect(html.indexOf("data-cv-decor")).toBeGreaterThan(-1);
		expect(html.indexOf("data-cv-decor")).toBeLessThan(html.indexOf("contenu"));
	});

	it("colonne sans décor : classes inchangées", () => {
		const html = renderColumn([]);
		expect(html).not.toContain("isolate");
		expect(html).not.toContain("data-cv-decor");
	});

	it("colonne avec décor : relative isolate et couche avant le contenu", () => {
		const html = renderColumn([item({ kind: "columnRule", anchor: "right" })]);
		expect(html).toContain("relative isolate");
		expect(html.indexOf("data-cv-decor")).toBeLessThan(html.indexOf("contenu"));
	});
});

describe("CvPageShell — bandeau de pied devant, autres décors derrière", () => {
	const html = renderToStaticMarkup(
		createElement(CvPageShell, {
			pageIndex: 0,
			paddingClass: "",
			pagePad: "2rem",
			background: "#fff",
			showSignature: false,
			pageDecor: [
				item({ anchor: "bottom-right" }),
				item({ kind: "footerBand", anchor: "bottom", color: "primaryColor" }),
			],
			primaryColor: "yellow-600",
			// biome-ignore lint/correctness/noChildrenProp: createElement dans un .ts, children est un prop requis
			children: createElement("p", null, "contenu"),
		}),
	);

	it("deux couches : l'une derrière le contenu, l'autre devant", () => {
		expect(html).toContain('data-cv-decor="back"');
		expect(html).toContain('data-cv-decor="front"');
	});

	it("le triangle est dans la couche derrière, le bandeau dans la couche devant", () => {
		const back = html.indexOf('data-cv-decor="back"');
		const front = html.indexOf('data-cv-decor="front"');
		expect(html.indexOf("<polygon")).toBeGreaterThan(back);
		expect(html.indexOf("<polygon")).toBeLessThan(front);
		expect(html.indexOf("height:14px")).toBeGreaterThan(front);
	});

	it("sans bandeau : pas de couche devant", () => {
		const noBand = renderToStaticMarkup(
			createElement(CvPageShell, {
				pageIndex: 0,
				paddingClass: "",
				pagePad: "2rem",
				background: "#fff",
				showSignature: false,
				pageDecor: [item({ anchor: "bottom-right" })],
				// biome-ignore lint/correctness/noChildrenProp: createElement dans un .ts, children est un prop requis
				children: createElement("p", null, "contenu"),
			}),
		);
		expect(noBand).not.toContain('data-cv-decor="front"');
	});
});

describe("ColumnDropZone — ordre de peinture des colonnes", () => {
	const renderColumn = (decor: ReturnType<typeof item>[]) =>
		renderToStaticMarkup(
			createElement(ColumnDropZone, {
				column: 1,
				className: "col-span-5 order-1",
				decor,
				primaryColor: "orange-500",
				// biome-ignore lint/correctness/noChildrenProp: createElement dans un .ts, children est un prop requis
				children: createElement("p", null, "contenu"),
			}),
		);

	it("une colonne à décor est au-dessus de sa voisine (z-[1]) : son contenu qui déborde reste visible", () => {
		expect(renderColumn([item({ kind: "footerBand", anchor: "bottom" })])).toContain(
			"relative isolate z-[1]",
		);
	});

	it("une colonne sans décor n'est pas modifiée", () => {
		const html = renderColumn([]);
		expect(html).not.toContain("z-[1]");
		expect(html).not.toContain("isolate");
	});
});
