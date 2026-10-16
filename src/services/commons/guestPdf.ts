import { ValidationError } from "../errors";
import { appSettingService } from "./appSettingService";

/** Prix d'affichage par défaut d'une impression invité (le prix encaissé est celui du Price Stripe). */
export const DEFAULT_GUEST_PDF_PRICE_CENTS = 399;

export const GUEST_PDF_SETTING_KEYS = {
	priceCents: "guestPdf.priceCents",
	stripePriceId: "guestPdf.stripePriceId",
} as const;

/** Durée de conservation du PDF invité (lien de téléchargement valable aussi longtemps). */
export const GUEST_PDF_RETENTION_DAYS = 30;

/** Taille max du snapshot envoyé par un invité (photo base64 comprise). */
export const GUEST_SNAPSHOT_MAX_BYTES = 1_500_000;
/** Taille max de la photo en base64. */
export const GUEST_PHOTO_MAX_CHARS = 400_000;

export type GuestPdfOffer = {
	priceCents: number;
	/** Price Stripe configuré : sans lui, l'achat est fermé. */
	stripePriceId: string | null;
};

function parsePositiveInt(raw: string | undefined): number | null {
	const value = Number.parseInt(raw ?? "", 10);
	return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Offre de base (template gratuit) : réglage admin en priorité, sinon env
 * (`STRIPE_GUEST_PDF_PRICE_ID`, `GUEST_PDF_PRICE_CENTS`), sinon 3,99 € sans Price.
 */
export async function getGuestPdfBaseOffer(): Promise<GuestPdfOffer> {
	const settings = await appSettingService.getMany(Object.values(GUEST_PDF_SETTING_KEYS));
	return {
		priceCents:
			parsePositiveInt(settings[GUEST_PDF_SETTING_KEYS.priceCents]) ??
			parsePositiveInt(process.env.GUEST_PDF_PRICE_CENTS) ??
			DEFAULT_GUEST_PDF_PRICE_CENTS,
		stripePriceId:
			settings[GUEST_PDF_SETTING_KEYS.stripePriceId]?.trim() ||
			process.env.STRIPE_GUEST_PDF_PRICE_ID?.trim() ||
			null,
	};
}

/**
 * Offre pour un template : premium = son prix catalogue (`priceCents` + `stripePriceId`),
 * sinon l'offre de base. Pas de crédit ni de cadeau pour un invité.
 */
export async function resolveGuestPdfOffer(template: {
	isPremium: boolean;
	priceCents: number | null;
	stripePriceId: string | null;
}): Promise<GuestPdfOffer> {
	if (template.isPremium) {
		if (template.stripePriceId && template.priceCents && template.priceCents > 0) {
			return { priceCents: template.priceCents, stripePriceId: template.stripePriceId };
		}
		return { priceCents: template.priceCents ?? 0, stripePriceId: null };
	}
	return getGuestPdfBaseOffer();
}

/** Offre achetable, ou erreur FR si le Price Stripe est absent. */
export function requireGuestPdfOffer(
	offer: GuestPdfOffer,
): GuestPdfOffer & { stripePriceId: string } {
	if (!offer.stripePriceId) {
		throw new ValidationError("L'impression sans compte n'est pas encore en vente pour ce modèle");
	}
	return { ...offer, stripePriceId: offer.stripePriceId };
}
