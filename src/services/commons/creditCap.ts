import { ValidationError } from "../errors";

/** Plafond de solde, appliqué séparément à `downloadCredits` et à `freeDownloadsRemaining`. */
export const MAX_CREDIT_BALANCE = 50;

export type CreditBalances = {
	downloadCredits: number;
	freeDownloadsRemaining: number;
};

/** Place restante avant le plafond (jamais négative, même si un solde le dépasse déjà). */
export function creditRoom(balance: number): number {
	return Math.max(0, MAX_CREDIT_BALANCE - balance);
}

/** Cadeau tronqué au plafond : on ne retire jamais rien, on accorde seulement ce qui tient. */
export function clampGrant(balance: number, amount: number): number {
	return Math.max(0, Math.min(amount, creditRoom(balance)));
}

/** Cadeaux d'un déblocage (crédits payants + téléchargements gratuits) tronqués au plafond. */
export function clampGifts(
	balances: CreditBalances,
	gifts: { downloadCredits: number; freeDownloads: number },
): { downloadCredits: number; freeDownloads: number } {
	return {
		downloadCredits: clampGrant(balances.downloadCredits, gifts.downloadCredits),
		freeDownloads: clampGrant(balances.freeDownloadsRemaining, gifts.freeDownloads),
	};
}

/**
 * Refuse l'achat d'un pack qui ferait dépasser le plafond (avant Checkout : jamais de crédits
 * payés perdus ensuite). Les deux soldes sont vérifiés, le pack doit être reçu en entier.
 */
export function assertPackFitsCap(
	balances: CreditBalances,
	pack: { downloadCredits: number; freeDownloads: number },
): void {
	if (pack.downloadCredits > MAX_CREDIT_BALANCE || pack.freeDownloads > MAX_CREDIT_BALANCE) {
		throw new ValidationError(
			`Ce pack dépasse le plafond de ${MAX_CREDIT_BALANCE} Originals par solde : il ne peut pas être acheté.`,
		);
	}
	if (balances.downloadCredits + pack.downloadCredits > MAX_CREDIT_BALANCE) {
		throw new ValidationError(
			`Plafond de ${MAX_CREDIT_BALANCE} Originals atteint : vous en avez ${balances.downloadCredits} et ce pack en ajoute ${pack.downloadCredits}. Utilisez-en quelques-uns avant de racheter (maximum ${creditRoom(balances.downloadCredits)} de plus pour l’instant).`,
		);
	}
	if (balances.freeDownloadsRemaining + pack.freeDownloads > MAX_CREDIT_BALANCE) {
		throw new ValidationError(
			`Plafond de ${MAX_CREDIT_BALANCE} téléchargements avec logo atteint : vous en avez ${balances.freeDownloadsRemaining} et ce pack en ajoute ${pack.freeDownloads}. Utilisez-en quelques-uns avant de racheter.`,
		);
	}
}
