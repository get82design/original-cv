/** Phrase exacte à saisir pour confirmer la suppression de compte (UI + serveur). */
export const DELETE_ACCOUNT_CONFIRMATION = "SUPPRIMER";

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Délai de grâce entre la demande de suppression et la purge définitive. */
export const ACCOUNT_GRACE_DAYS = 30;

/** Date de purge définitive d'un compte supprimé à `deletedAt`. */
export function accountPurgeDate(deletedAt: Date): Date {
	return new Date(deletedAt.getTime() + ACCOUNT_GRACE_DAYS * DAY_MS);
}
