/** Valeur texte considérée vide pour le rendu PDF (pas de placeholder). */
export function isPrintEmpty(value: unknown): boolean {
	return !String(value ?? "").trim();
}
