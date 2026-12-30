/**
 * À écrire sur les lignes conservées avant de les renuméroter une par une : elles quittent la plage
 * des numéros utilisés, sinon la règle « un seul élément par numéro » refuse un échange (1 ↔ 2).
 */
export const RELEASE_ORDER = { order: { decrement: 1_000_000 } } as const;

/**
 * Numéro à enregistrer pour chaque élément : celui reçu ou, à défaut, sa position. Si deux éléments
 * portent le même numéro (suppression puis ajout dans le formulaire), la position fait foi pour tous.
 */
export function withUniqueOrder<T extends { order?: number | undefined }>(
	items: T[],
	first: 0 | 1,
): { item: T; order: number }[] {
	const positioned = items.map((item, index) => ({ item, order: index + first }));
	const received = positioned.map(({ item, order }) => ({ item, order: item.order ?? order }));
	const distinct = new Set(received.map(({ order }) => order)).size === items.length;
	return distinct ? received : positioned;
}
