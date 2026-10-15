import { ValidationError } from "../errors";
import { appSettingService } from "./appSettingService";

/** Prix d'affichage par défaut d'un emplacement CV (le prix encaissé est celui du Price Stripe). */
export const DEFAULT_CV_SLOT_PRICE_CENTS = 300;

export const CV_SLOT_SETTING_KEYS = {
	priceCents: "cvSlot.priceCents",
	stripePriceId: "cvSlot.stripePriceId",
	costPaidCredits: "cvSlot.costPaidCredits",
	costFreeCredits: "cvSlot.costFreeCredits",
} as const;

export type CvSlotOffer = {
	priceCents: number;
	/** Price Stripe configuré : sans lui, l'achat en € est fermé. */
	stripePriceId: string | null;
	/** Prix en crédits payants (`downloadCredits`) ; null = option non proposée. */
	costPaidCredits: number | null;
	/** Prix en crédits gratuits (`freeDownloadsRemaining`) ; null = option non proposée. */
	costFreeCredits: number | null;
};

/** Limite effective de CV : base (plan / cadeaux) + emplacements achetés. */
export function cvLimit(user: { maxCvs: number; extraStorageSlots: number }): number {
	return user.maxCvs + user.extraStorageSlots;
}

function parsePositiveInt(raw: string | undefined): number | null {
	const value = Number.parseInt(raw ?? "", 10);
	return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Offre courante : réglage admin (base) en priorité, sinon variables d'env
 * (`STRIPE_CV_SLOT_PRICE_ID`, `CV_SLOT_PRICE_CENTS`), sinon 3 € sans Price.
 * Les coûts en crédits n'existent qu'en base (absent = option non proposée).
 */
export async function getCvSlotOffer(): Promise<CvSlotOffer> {
	const settings = await appSettingService.getMany(Object.values(CV_SLOT_SETTING_KEYS));
	return {
		priceCents:
			parsePositiveInt(settings[CV_SLOT_SETTING_KEYS.priceCents]) ??
			parsePositiveInt(process.env.CV_SLOT_PRICE_CENTS) ??
			DEFAULT_CV_SLOT_PRICE_CENTS,
		stripePriceId:
			settings[CV_SLOT_SETTING_KEYS.stripePriceId]?.trim() ||
			process.env.STRIPE_CV_SLOT_PRICE_ID?.trim() ||
			null,
		costPaidCredits: parsePositiveInt(settings[CV_SLOT_SETTING_KEYS.costPaidCredits]),
		costFreeCredits: parsePositiveInt(settings[CV_SLOT_SETTING_KEYS.costFreeCredits]),
	};
}

/** Offre achetable en €, ou erreur FR si le Price Stripe n'est pas configuré. */
export async function requireCvSlotOffer(): Promise<CvSlotOffer & { stripePriceId: string }> {
	const offer = await getCvSlotOffer();
	if (!offer.stripePriceId) {
		throw new ValidationError("Les emplacements de CV ne sont pas encore en vente");
	}
	return { ...offer, stripePriceId: offer.stripePriceId };
}
