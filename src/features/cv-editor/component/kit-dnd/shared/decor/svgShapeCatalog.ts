import type { DecorShapeKey } from "@/services/schemas/decorShapes";

/**
 * Catalogue des formes SVG de décor (`kind: "svgShape"`).
 *
 * Une forme = un `viewBox`, un coin « natif » (celui pour lequel elle est dessinée) et des tracés
 * (`d`) rangés par **emplacement de couleur** :
 * - `1` : couleur du décor (couleur du CV + nuance éventuelle) ;
 * - `2` : version plus claire (mélange à 55 % avec du blanc) ;
 * - `3` : version très claire (mélange à 25 % avec du blanc) ;
 * - `"white"` : blanc fixe.
 * Les tracés se dessinent dans l'ordre : le dernier est au-dessus.
 *
 * Ajouter / remplacer une forme depuis Illustrator : voir `docs/cv-layout-config.md` §4c.
 * Les formes ci-dessous sont **provisoires** (dessinées à la main) : les remplacer par les SVG finaux
 * en gardant la clé, la couleur de chaque calque devenant un emplacement.
 */

export type ShapeSlot = 1 | 2 | 3 | "white";
export type ShapeCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export type SvgShapeDef = {
	viewBox: { width: number; height: number };
	/** Coin pour lequel la forme est dessinée ; les autres coins s'obtiennent par symétrie. */
	native: ShapeCorner;
	/** Largeur (px) quand le décor ne précise pas `size`. */
	defaultWidth: number;
	paths: readonly { d: string; slot: ShapeSlot }[];
	/**
	 * Bande horizontale du dessin (en unités du viewBox) qui peut s'étirer sans déformer la forme :
	 * au-dessus et en dessous, les « chapeaux » gardent leurs proportions. Requis pour `fitContent`.
	 */
	stretchY?: { from: number; to: number };
};

export const SVG_SHAPE_CATALOG: Record<DecorShapeKey, SvgShapeDef> = {
	// Deux vagues imbriquées dans un coin (la plus claire à l'intérieur).
	"wave-duo": {
		viewBox: { width: 400, height: 230 },
		native: "top-right",
		defaultWidth: 360,
		paths: [
			{ d: "M110 0 H400 V190 C330 140 260 160 190 130 C120 100 150 40 110 0 Z", slot: 1 },
			{ d: "M220 0 H400 V130 C370 100 330 106 290 90 C240 70 250 30 220 0 Z", slot: 2 },
		],
	},
	// Bande ondulée sur toute la largeur du haut (ou du bas, par symétrie), deux tons.
	"wave-band": {
		viewBox: { width: 1000, height: 150 },
		native: "top-right",
		defaultWidth: 940,
		paths: [
			{
				d: "M0 0 H1000 V90 C900 140 800 40 700 70 C600 100 500 50 400 80 C300 110 200 60 100 90 C50 105 20 95 0 90 Z",
				slot: 1,
			},
			{
				d: "M0 0 H1000 V50 C900 90 800 10 700 35 C600 60 500 20 400 45 C300 70 200 30 100 50 C50 60 20 55 0 52 Z",
				slot: 2,
			},
		],
	},
	// Masse arrondie dans un coin, deux tons.
	"blob-corner": {
		viewBox: { width: 300, height: 300 },
		native: "top-right",
		defaultWidth: 260,
		paths: [
			{ d: "M300 0 V230 C240 250 170 220 140 160 C110 100 140 40 190 0 Z", slot: 1 },
			{ d: "M300 0 V150 C260 160 220 140 205 100 C190 60 210 25 235 0 Z", slot: 2 },
		],
	},
	// Panneau pleine hauteur de la sidebar (3/8 de la page = 338 px), coin haut-droit arrondi en arche.
	// À poser dans la zone `sidebar` (largeur 338 px) : il remplace le fond de colonne.
	"arch-panel": {
		viewBox: { width: 338, height: 1300 },
		native: "top-left",
		defaultWidth: 338,
		paths: [{ d: "M0 0 H158 C257.4 0 338 80.6 338 180 V1300 H0 Z", slot: 1 }],
	},
	// Panneau flottant de sidebar : coins droits arrondis (haut et bas), il ne va pas jusqu'au bas de la page.
	// À poser dans la zone `sidebar` (338 px) ; `offsetY` le décale sous le header.
	"rounded-panel": {
		viewBox: { width: 338, height: 700 },
		native: "top-left",
		defaultWidth: 338,
		paths: [
			{ d: "M0 0 H258 C302.2 0 338 35.8 338 80 V620 C338 664.2 302.2 700 258 700 H0 Z", slot: 1 },
		],
		// entre les deux arrondis, la forme est un rectangle : on peut l'étirer (`fitContent`)
		stretchY: { from: 80, to: 620 },
	},
};
