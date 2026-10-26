import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CvDecorLayer } from "@/features/cv-editor/component/kit-dnd/shared/decor/CvDecorLayer";
import { SVG_SHAPE_CATALOG } from "@/features/cv-editor/component/kit-dnd/shared/decor/svgShapeCatalog";
import {
	decorOccupiesBottom,
	decorReservePx,
	isFrontDecor,
	shapeFlip,
	shapeSlotColor,
} from "@/features/cv-editor/utils/cvDecor";
import { decorItemSchema, templateLayoutSchema } from "@/services/schemas/cvTemplate.schema";
import { DECOR_SHAPE_KEYS } from "@/services/schemas/decorShapes";
import { sharedLayout } from "../../../prisma/seedDatas/cv-template/_shared/layouts";

const item = (partial: Record<string, unknown>) =>
	decorItemSchema.parse({ kind: "svgShape", shape: "wave-duo", anchor: "top-right", ...partial });

const render = (decor: ReturnType<typeof item>[], primaryColor = "blue-800") =>
	renderToStaticMarkup(createElement(CvDecorLayer, { decor, primaryColor }));

describe("catalogue des formes SVG", () => {
	it("les clés du catalogue sont exactement celles acceptées par le serveur", () => {
		expect(Object.keys(SVG_SHAPE_CATALOG).sort()).toEqual([...DECOR_SHAPE_KEYS].sort());
	});

	it("chaque forme a un viewBox valide, au moins un tracé, des emplacements connus", () => {
		for (const [key, def] of Object.entries(SVG_SHAPE_CATALOG)) {
			expect(def.viewBox.width, key).toBeGreaterThan(0);
			expect(def.viewBox.height, key).toBeGreaterThan(0);
			expect(def.defaultWidth, key).toBeGreaterThan(0);
			expect(def.paths.length, key).toBeGreaterThan(0);
			for (const path of def.paths) {
				expect([1, 2, 3, "white"], key).toContain(path.slot);
				// tracé simple : commandes SVG, nombres et séparateurs seulement (jamais de balise ni de script)
				expect(path.d, key).toMatch(/^[MmLlHhVvCcSsQqTtAaZz0-9.,\-\s]+$/);
			}
		}
	});

	it("une forme est dessinée pour un coin", () => {
		for (const def of Object.values(SVG_SHAPE_CATALOG)) {
			expect(["top-left", "top-right", "bottom-left", "bottom-right"]).toContain(def.native);
		}
	});
});

describe("shapeFlip", () => {
	it("même coin que le coin natif : aucune symétrie", () => {
		expect(shapeFlip("top-right", "top-right")).toEqual({ flipX: false, flipY: false });
	});

	it("symétrie horizontale, verticale ou les deux selon le coin visé", () => {
		expect(shapeFlip("top-right", "top-left")).toEqual({ flipX: true, flipY: false });
		expect(shapeFlip("top-right", "bottom-right")).toEqual({ flipX: false, flipY: true });
		expect(shapeFlip("top-right", "bottom-left")).toEqual({ flipX: true, flipY: true });
	});

	it("fonctionne aussi pour une forme dessinée pour un autre coin", () => {
		expect(shapeFlip("bottom-left", "bottom-left")).toEqual({ flipX: false, flipY: false });
		expect(shapeFlip("bottom-left", "top-right")).toEqual({ flipX: true, flipY: true });
	});

	it("ancrage qui n'est pas un coin : null", () => {
		for (const anchor of ["top", "bottom", "left", "right"] as const) {
			expect(shapeFlip("top-right", anchor)).toBeNull();
		}
	});
});

describe("shapeSlotColor", () => {
	it("1 = couleur du décor, 2 et 3 = mélanges de plus en plus clairs, white = blanc", () => {
		expect(shapeSlotColor(1, "var(--blue-200)")).toBe("var(--blue-200)");
		expect(shapeSlotColor(2, "var(--blue-200)")).toBe(
			"color-mix(in srgb, var(--blue-200) 55%, white)",
		);
		expect(shapeSlotColor(3, "var(--blue-200)")).toBe(
			"color-mix(in srgb, var(--blue-200) 25%, white)",
		);
		expect(shapeSlotColor("white", "var(--blue-200)")).toBe("#ffffff");
	});
});

describe("SvgShape (rendu)", () => {
	it("forme du haut-droit : largeur = size, hauteur selon le rapport du dessin, collée au coin", () => {
		const html = render([item({ shape: "wave-duo", size: 400, anchor: "top-right" })]);
		// wave-duo : viewBox 400 x 230
		expect(html).toContain("width:400px");
		expect(html).toContain("height:230px");
		expect(html).toContain("top:0");
		expect(html).toContain("right:0");
		expect(html).toContain('viewBox="0 0 400 230"');
		expect(html).not.toContain("scale(");
	});

	it("sans size : largeur par défaut de la forme", () => {
		const html = render([item({ shape: "wave-band" })]);
		// wave-band : largeur par défaut 940, viewBox 1000 x 150 → hauteur 141
		expect(html).toContain("width:940px");
		expect(html).toContain("height:141px");
	});

	it("bas-gauche : symétrie sur les deux axes, collée en bas à gauche", () => {
		const html = render([item({ anchor: "bottom-left" })]);
		expect(html).toContain("scale(-1, -1)");
		expect(html).toContain("bottom:0");
		expect(html).toContain("left:0");
	});

	it("haut-gauche : symétrie horizontale seulement", () => {
		expect(render([item({ anchor: "top-left" })])).toContain("scale(-1, 1)");
	});

	it("couleurs : l'emplacement 1 prend la couleur du décor, le 2 une version plus claire", () => {
		const html = render([item({ color: "primaryColor", shade: "-100" })]);
		expect(html).toContain("fill:var(--blue-100)");
		expect(html).toContain("fill:color-mix(in srgb, var(--blue-100) 55%, white)");
	});

	it("couleur de thème, jamais de valeur libre : gris avec nuance", () => {
		expect(render([item({ color: "gray", shade: "-300" })])).toContain("fill:var(--gray-300)");
	});

	it("opacité et décalage horizontal", () => {
		const html = render([item({ opacity: 0.5, offset: -10 })]);
		expect(html).toContain("opacity:0.5");
		expect(html).toContain("translateX(-10px)");
	});

	it("ancrage qui n'est pas un coin, ou forme absente : rien n'est dessiné", () => {
		expect(render([item({ anchor: "top" })])).not.toContain("<path");
		expect(
			render([decorItemSchema.parse({ kind: "svgShape", anchor: "top-right" })]),
		).not.toContain("<path");
	});

	it("la couche reste derrière le contenu (z-index -1), masquée aux lecteurs d'écran", () => {
		const html = render([item({})]);
		expect(html).toContain("z-index:-1");
		expect(html).toContain('aria-hidden="true"');
	});

	it("les tracés sont dessinés dans l'ordre : le plus clair par-dessus", () => {
		const html = render([item({ shape: "wave-duo" })]);
		expect(html.indexOf("fill:var(--blue-800)")).toBeLessThan(html.indexOf("color-mix"));
	});
});

describe("svgShape et pagination / signature", () => {
	it("n'occupe le bas de page que s'il est ancré en bas", () => {
		expect(decorOccupiesBottom([item({ anchor: "bottom-left" })])).toBe(true);
		expect(decorOccupiesBottom([item({ anchor: "bottom-right" })])).toBe(true);
		expect(decorOccupiesBottom([item({ anchor: "top-right" })])).toBe(false);
	});

	it("ne réserve aucune hauteur et reste derrière le contenu", () => {
		expect(decorReservePx([item({ zone: "main" })], "main")).toBe(0);
		expect(isFrontDecor(item({}))).toBe(false);
	});
});

describe("svgShape — schéma", () => {
	const legacy = () => {
		const { decor: _decor, ...rest } = sharedLayout;
		return rest;
	};

	it("exige une forme du catalogue", () => {
		const withoutShape = { kind: "svgShape", anchor: "top-right" };
		expect(templateLayoutSchema.safeParse({ ...legacy(), decor: [withoutShape] }).success).toBe(
			false,
		);
		expect(
			templateLayoutSchema.safeParse({
				...legacy(),
				decor: [{ ...withoutShape, shape: "wave-duo" }],
			}).success,
		).toBe(true);
	});

	it("refuse une forme inconnue (aucun SVG fourni par l'utilisateur)", () => {
		expect(
			templateLayoutSchema.safeParse({
				...legacy(),
				decor: [{ kind: "svgShape", shape: "<svg onload=alert(1)>", anchor: "top-right" }],
			}).success,
		).toBe(false);
	});

	it("les autres types de décor n'ont pas besoin de forme", () => {
		expect(
			templateLayoutSchema.safeParse({ ...legacy(), decor: [{ kind: "cornerTriangle" }] }).success,
		).toBe(true);
	});

	it("la largeur d'une forme peut couvrir toute la page (jusqu'à 1000 px)", () => {
		expect(
			decorItemSchema.safeParse({ kind: "svgShape", shape: "wave-band", size: 940 }).success,
		).toBe(true);
		expect(
			decorItemSchema.safeParse({ kind: "svgShape", shape: "wave-band", size: 1001 }).success,
		).toBe(false);
	});
});

describe("arch-panel — panneau de sidebar", () => {
	it("dessiné pour le haut-gauche, 338 x 1300 : la largeur d'une sidebar 3/8 sur toute la hauteur de la page", () => {
		const def = SVG_SHAPE_CATALOG["arch-panel"];
		expect(def.native).toBe("top-left");
		expect(def.viewBox).toEqual({ width: 338, height: 1300 });
		expect(def.defaultWidth).toBe(338);
		expect(def.paths).toHaveLength(1);
	});

	it("posé en haut à gauche d'une sidebar : taille 338 x 1300, aucune symétrie", () => {
		const html = render(
			[
				item({
					shape: "arch-panel",
					zone: "sidebar",
					anchor: "top-left",
					size: 338,
					shade: "-200",
				}),
			],
			"taupe-600",
		);
		expect(html).toContain("width:338px");
		expect(html).toContain("height:1300px");
		expect(html).toContain("top:0");
		expect(html).toContain("left:0");
		expect(html).not.toContain("scale(");
		expect(html).toContain("fill:var(--taupe-200)");
	});

	it("sidebar à droite (haut-droit) : retourné horizontalement, l'arche passe côté intérieur", () => {
		const html = render([item({ shape: "arch-panel", zone: "sidebar", anchor: "top-right" })]);
		expect(html).toContain("scale(-1, 1)");
	});

	it("le tracé reste dans le cadre : l'arche ne dépasse pas le viewBox", () => {
		const d = SVG_SHAPE_CATALOG["arch-panel"].paths[0]?.d ?? "";
		const numbers = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
		expect(Math.max(...numbers)).toBeLessThanOrEqual(1300);
		expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
	});
});
