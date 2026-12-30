/**
 * Ce que la fenêtre de téléchargement permet et explique. Quand la limite du jour ou un modèle
 * premium bloque, le solde n'y est pour rien : ni « plus de Minis », ni proposition d'achat.
 */
export function getDownloadAvailability(input: {
	freeDownloadsRemaining: number;
	downloadCredits: number;
	premiumLocked: boolean;
	dailyLimitReached: boolean;
}) {
	const blocked = input.premiumLocked || input.dailyLimitReached;
	const hasFree = input.freeDownloadsRemaining > 0;
	const hasPaid = input.downloadCredits > 0;
	return {
		canFree: !blocked && hasFree,
		canPaid: !blocked && hasPaid,
		freeExhausted: !blocked && !hasFree,
		paidExhausted: !blocked && !hasPaid,
	};
}
