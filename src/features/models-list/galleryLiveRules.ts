import type { TemplateStyleCategory } from "../../../generated/prisma/enums";

/** Au-delà de ce nombre de cartes affichées, le panneau Modifications se verrouille. */
export const GALLERY_MODIFICATIONS_MAX = 12;

/**
 * Verrou panneau Modifications : basé sur les cartes PNG affichées
 * (l’aperçu live ne démarre qu’à l’ouverture du panneau).
 */
export function isGalleryModificationsLocked(
	shownCount: number,
	max = GALLERY_MODIFICATIONS_MAX,
): boolean {
	return shownCount > max;
}

export type GalleryAccessFilter = "all" | "free" | "premium";

/** Filtre gratuit / premium de la galerie. */
export function matchesGalleryAccess(isPremium: boolean, filter: GalleryAccessFilter): boolean {
	if (filter === "all") return true;
	return filter === "premium" ? isPremium : !isPremium;
}

export type GalleryListQuery = {
	styleFilter: "all" | TemplateStyleCategory;
	accessFilter: GalleryAccessFilter;
	selectionMode: boolean;
};

type GalleryTemplate = {
	id: string;
	styleCategory: TemplateStyleCategory;
	isPremium: boolean;
	isFeatured: boolean;
};

/** Modèles de la galerie pour ces filtres, « À la une » en tête. */
export function filterGalleryTemplates<T extends GalleryTemplate>(
	templates: readonly T[] | undefined,
	query: GalleryListQuery,
	selectedIds: ReadonlySet<string>,
): T[] {
	return (templates ?? [])
		.filter(
			(t) =>
				(query.styleFilter === "all" || t.styleCategory === query.styleFilter) &&
				matchesGalleryAccess(t.isPremium, query.accessFilter) &&
				(!query.selectionMode || selectedIds.has(t.id)),
		)
		.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
}

/**
 * Carte en mini-CV live si déjà montée.
 * Persiste après fermeture du panneau ; reset au changement de filtre.
 */
export function isGalleryCardLive(cardIndex: number, liveCount: number): boolean {
	return cardIndex < liveCount;
}

/** Continuer le montage progressif tant que la session live est armée. */
export function shouldProgressGalleryLive(
	liveArmed: boolean,
	liveCount: number,
	shownCount: number,
): boolean {
	return liveArmed && liveCount < shownCount;
}

/**
 * Si des mini-CV sont montés, différer le swap de liste :
 * d’abord peindre les PNG cibles, puis démonter le live hors écran.
 */
export function shouldDeferGalleryListSwap(liveCount: number): boolean {
	return liveCount > 0;
}
