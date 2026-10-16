/**
 * Préfixe de clé relatif pour une suppression en masse (ex. `userId/` ou `userId/cvId-`).
 * Garde-fou : un préfixe vide, trop court ou avec `..` viderait tout le stockage.
 */
export function sanitizeDeletePrefix(prefix: string): string {
	const cleaned = prefix.replace(/\\/g, "/").replace(/^\/+/, "");
	if (cleaned.length < 8 || cleaned.includes("..") || cleaned.includes("//")) {
		throw new Error(`Invalid preview storage prefix: ${prefix}`);
	}
	return cleaned;
}
