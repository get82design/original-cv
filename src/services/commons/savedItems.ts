import { ForbiddenError } from "../errors";

/**
 * Chaque id reçu doit être une ligne du CV, du profil ou de l'élément enregistré : sinon il vient
 * d'un autre compte, ou l'élément a été supprimé entre-temps (autre onglet). Rien n'est alors écrit.
 */
export function assertOwnedItems(ids: string[], ownedCount: number): void {
	if (new Set(ids).size === ownedCount) return;
	throw new ForbiddenError(
		"FORBIDDEN",
		"Un élément n'existe plus ou ne vous appartient pas. Rechargez la page, puis réessayez.",
	);
}

/**
 * Prépare les compétences ou tags d'un groupe : une seule fois chaque entrée, et l'id de ligne n'est
 * gardé que si la ligne est dans ce groupe avec la même entrée. Sinon (nom changé, glissé depuis un
 * autre groupe, id étranger) une nouvelle ligne est créée, sans toucher à l'ancienne.
 */
export function planCatalogLinks<T extends { id?: string | undefined; catalogId: string }>(
	items: T[],
	rows: { id: string; catalogId: string }[],
) {
	const seen = new Set<string>();
	return items
		.filter(({ catalogId }) => !seen.has(catalogId) && seen.add(catalogId))
		.map((item) => ({
			...item,
			id: rows.some((r) => r.id === item.id && r.catalogId === item.catalogId)
				? item.id
				: undefined,
		}));
}
