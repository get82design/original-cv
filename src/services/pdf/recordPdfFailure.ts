import { adminApiErrorService } from "../admin/adminApiErrorService";

/** Seul texte montré à l'utilisateur : le détail technique va dans « Erreurs API » (admin). */
export const PDF_FAILED_MESSAGE = "La génération du PDF a échoué. Réessayez dans quelques minutes.";
export const PDF_FAILED_NOT_DEBITED_MESSAGE =
	"La génération du PDF a échoué. Aucun crédit n’a été débité : réessayez dans quelques minutes.";

/** Les adresses de Browserless et du rendu portent un jeton : jamais dans le journal. */
export function redactTokens(text: string): string {
	return text.replace(/(token=)[^&\s"'<>)]+/gi, "$1***");
}

/**
 * Journalise une panne de génération. Elle a lieu en arrière-plan, hors de tRPC : sans cet appel,
 * rien n'apparaît côté admin. Ne lève jamais, pour ne pas bloquer le passage en FAILED.
 */
export async function recordPdfFailure(input: {
	/** Même forme qu'une procédure tRPC, pour le filtre admin. */
	path: "pdf.generate" | "guest.generate";
	/** Repère du job ou de l'achat, avec une précision éventuelle. */
	context: string;
	error: unknown;
	userId?: string | null;
}): Promise<void> {
	const { path, context, error, userId = null } = input;
	const detail = error instanceof Error ? error.message : String(error);
	try {
		await adminApiErrorService.create({
			path,
			code: "INTERNAL_SERVER_ERROR",
			message: redactTokens(`${context} : ${detail}`),
			userId,
		});
	} catch (err) {
		console.error("[recordPdfFailure]", context, err);
	}
}
