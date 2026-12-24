/** Texte d’un champ « une ligne » : les sauts de ligne collés deviennent une espace. */
export function toSingleLine(value: string): string {
	return value.replace(/\s*[\r\n]+\s*/g, " ");
}
