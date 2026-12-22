import type {
	ShapeCorner,
	ShapeSlot,
} from "@/features/cv-editor/component/kit-dnd/shared/decor/svgShapeCatalog";
import type { DecorItem, DecorKind } from "@/services/schemas/cvTemplate.schema";

/**
 * Logique pure des décors de page (`layout.decor`) : quels décors sur quelle page, quelle hauteur
 * réserver dans la pagination, couleur et dimensions. Le rendu est dans `CvDecorLayer`.
 */

export type DecorZone = DecorItem["zone"];

/** Hauteur du pied de sidebar creusé d'un arc (aligné sur `SIDEBAR_FOOTER_HEIGHT_PX`). */
export const SIDEBAR_ARC_FOOTER_HEIGHT_PX = 96;

/**
 * Hauteur réservée dans la pagination de la colonne par type de décor (tout décor absent : 0).
 * La réserve vaut sur toutes les pages : la pagination ne sait pas où tombera la dernière.
 */
const DECOR_RESERVE_PX: Partial<Record<DecorKind, number>> = {
	sidebarArcFooter: SIDEBAR_ARC_FOOTER_HEIGHT_PX,
};

type LegacyDecorLayout = {
	decor?: readonly DecorItem[] | undefined;
	sidebarFooter?: boolean | undefined;
};

/**
 * Décors effectifs d'un layout : `decor`, plus l'ancien booléen `sidebarFooter` converti en
 * décor `sidebarArcFooter` (dernière page, bas de sidebar) s'il n'est pas déjà décrit dans `decor`.
 */
export function effectiveDecor(layout: LegacyDecorLayout | null | undefined): DecorItem[] {
	const decor = [...(layout?.decor ?? [])];
	if (layout?.sidebarFooter && !decor.some((d) => d.kind === "sidebarArcFooter")) {
		decor.push({
			kind: "sidebarArcFooter",
			zone: "sidebar",
			pages: "last",
			anchor: "bottom",
			color: "primaryColor",
			opacity: 1,
		});
	}
	return decor;
}

/** Décors à rendre sur une page (index 0-based) d'un CV de `pageCount` pages. */
export function resolveDecorsForPage(
	decor: readonly DecorItem[],
	pageIndex: number,
	pageCount: number,
): DecorItem[] {
	const lastIndex = Math.max(1, pageCount) - 1;
	return decor.filter((d) => {
		if (d.pages === "all") return true;
		if (d.pages === "first") return pageIndex === 0;
		return pageIndex === lastIndex;
	});
}

/**
 * Un décor occupe le bas de page quand il s'y ancre : triangle dans un coin bas, ou pied de sidebar.
 * Dans ce cas la signature (« Édité sur … » + logo) ne doit pas ajouter son propre habillage.
 */
export function decorOccupiesBottom(decor: readonly DecorItem[]): boolean {
	return decor.some(
		(d) =>
			d.kind === "sidebarArcFooter" ||
			d.kind === "footerBand" ||
			((d.kind === "cornerTriangle" || d.kind === "svgShape") && d.anchor.startsWith("bottom")),
	);
}

/** Décors d'une zone donnée (page, sidebar ou main). */
export function decorsForZone(decor: readonly DecorItem[], zone: DecorZone): DecorItem[] {
	return decor.filter((d) => d.zone === zone);
}

/** Hauteur à retirer de la pagination d'une colonne (0 si aucun décor ne mord dessus). */
export function decorReservePx(decor: readonly DecorItem[], zone: "sidebar" | "main"): number {
	return decor.reduce(
		(max, d) => (d.zone === zone ? Math.max(max, DECOR_RESERVE_PX[d.kind] ?? 0) : max),
		0,
	);
}

/** Espace en haut de colonne (px) demandé par des décors déjà filtrés pour une page et une zone. */
export function decorPadTopPx(decor: readonly Pick<DecorItem, "padTop">[]): number {
	return decor.reduce((max, d) => Math.max(max, d.padTop ?? 0), 0);
}

/**
 * Espace en haut de colonne à retirer de la pagination d'une zone, réparti comme `packSectionsIntoPages`
 * l'attend : `everyPage` (décors `all` / `last`, la pagination ne sait pas où tombera la dernière page)
 * est retiré de la hauteur de chaque page ; `firstPageExtra` complète sur la première page seulement
 * (décors `first` plus hauts), à ajouter à la hauteur du header.
 */
export function decorPadTopReserve(
	decor: readonly DecorItem[],
	zone: "sidebar" | "main",
): { everyPage: number; firstPageExtra: number } {
	const inZone = decor.filter((d) => d.zone === zone);
	const everyPage = decorPadTopPx(inZone.filter((d) => d.pages !== "first"));
	const firstPage = decorPadTopPx(inZone.filter((d) => d.pages !== "last"));
	return { everyPage, firstPageExtra: Math.max(0, firstPage - everyPage) };
}

/** Taille par défaut (px) quand `size` est absent : côté d'un triangle, épaisseur d'un trait. */
const DEFAULT_SIZE_PX: Partial<Record<DecorKind, number>> = {
	cornerTriangle: 190,
	columnRule: 3,
	footerBand: 14,
};

/**
 * Décors dessinés **devant** les fonds de colonne (et non derrière le contenu) : un bandeau au bord
 * de la page recouvre aussi le fond de la sidebar, et rien ne passe dessous (la signature réserve
 * le bas de page). Ils restent sous la signature.
 */
export function isFrontDecor(item: Pick<DecorItem, "kind">): boolean {
	return item.kind === "footerBand";
}

/** Côté du triangle (px), épaisseur du trait ou hauteur du bandeau de pied (px) ; 0 pour les autres. */
export function decorSizePx(item: Pick<DecorItem, "kind" | "size">): number {
	return item.size ?? DEFAULT_SIZE_PX[item.kind] ?? 0;
}

/** Marge de page « sm » (`marge: "sm"` = `p-8`) : référence de `growWithMargin`. */
const REFERENCE_MARGIN_CSS = "2rem";

/**
 * Côté du triangle en CSS. Avec `growWithMargin`, on ajoute l'écart entre la marge de page réelle
 * (`--page-pad`, posée par `CvPageShell`) et « sm » : la photo, décalée du coin par cette marge,
 * garde la même place sur le triangle.
 */
export function decorSizeCss(item: Pick<DecorItem, "kind" | "size" | "growWithMargin">): string {
	const px = decorSizePx(item);
	return item.growWithMargin
		? `calc(${px}px + var(--page-pad) - ${REFERENCE_MARGIN_CSS})`
		: `${px}px`;
}

/**
 * Couleur CSS (variable de thème) d'un décor : jamais de valeur libre.
 * `primaryColor` = couleur du CV (ex. `teal-600`) ; avec `shade`, on garde sa teinte et on
 * change la nuance. Noir / blanc n'ont pas de nuance ; le gris vaut `-500` par défaut.
 */
export function decorColorVar(
	item: Pick<DecorItem, "color" | "shade">,
	primaryColor: string | null | undefined,
): string {
	if (item.color === "black") return "var(--black)";
	if (item.color === "white") return "var(--white)";
	if (item.color === "gray") return `var(--gray${item.shade ?? "-500"})`;

	const primary = primaryColor?.trim() || "gray-600";
	const hue = primary.split("-")[0] ?? "gray";
	if (hue === "black" || hue === "white") return `var(--${hue})`;
	return item.shade ? `var(--${hue}${item.shade})` : `var(--${primary})`;
}

/**
 * Points du polygone d'un triangle rectangle de côté `size` dont l'angle droit est dans le coin
 * `anchor`. `null` si l'ancrage n'est pas un coin.
 */
export function cornerTrianglePoints(anchor: DecorItem["anchor"], size: number): string | null {
	const s = size;
	switch (anchor) {
		case "top-left":
			return `0,0 ${s},0 0,${s}`;
		case "top-right":
			return `0,0 ${s},0 ${s},${s}`;
		case "bottom-left":
			return `0,0 0,${s} ${s},${s}`;
		case "bottom-right":
			return `${s},0 ${s},${s} 0,${s}`;
		default:
			return null;
	}
}

const SHAPE_CORNERS: readonly string[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

/**
 * Symétries à appliquer à une forme dessinée pour le coin `native` afin de l'ancrer dans `anchor`.
 * `null` si l'ancrage n'est pas un coin (une forme ne se place que dans un coin).
 */
export function shapeFlip(
	native: ShapeCorner,
	anchor: DecorItem["anchor"],
): { flipX: boolean; flipY: boolean } | null {
	if (!SHAPE_CORNERS.includes(anchor)) return null;
	const [anchorV, anchorH] = anchor.split("-");
	const [nativeV, nativeH] = native.split("-");
	return { flipX: anchorH !== nativeH, flipY: anchorV !== nativeV };
}

/** Part de la couleur du décor conservée pour les emplacements clairs (le reste est du blanc). */
const SHAPE_SLOT_MIX: Record<2 | 3, number> = { 2: 55, 3: 25 };

/**
 * Couleur CSS d'un emplacement de couleur d'une forme SVG, dérivée de la couleur du décor `base`
 * (valeur `var(--…)`) : 1 = base, 2 / 3 = versions plus claires, `"white"` = blanc fixe.
 */
export function shapeSlotColor(slot: ShapeSlot, base: string): string {
	if (slot === 1) return base;
	if (slot === "white") return "#ffffff";
	return `color-mix(in srgb, ${base} ${SHAPE_SLOT_MIX[slot]}%, white)`;
}
