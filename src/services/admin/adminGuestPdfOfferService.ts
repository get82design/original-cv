import { appSettingService } from "../commons/appSettingService";
import {
	getGuestPdfBaseOffer,
	GUEST_PDF_SETTING_KEYS,
	type GuestPdfOffer,
} from "../commons/guestPdf";
import { ValidationError } from "../errors";

export type AdminGuestPdfOffer = GuestPdfOffer & {
	/** Valeurs posées en admin (null = repli sur l'env / le défaut). */
	configured: { priceCents: number | null; stripePriceId: string | null };
};

export type AdminGuestPdfOfferInput = {
	/** Prix d'affichage en centimes ; null = retour au défaut / env. */
	priceCents: number | null;
	/** Price Stripe (`price_…`) ; null ou vide = retour à l'env. */
	stripePriceId: string | null;
};

const MAX_PRICE_CENTS = 100_000;

/** Offre « impression sans compte » pour les templates gratuits (les premium ont leur propre prix). */
export class AdminGuestPdfOfferService {
	async getOffer(): Promise<AdminGuestPdfOffer> {
		const [offer, settings] = await Promise.all([
			getGuestPdfBaseOffer(),
			appSettingService.getMany(Object.values(GUEST_PDF_SETTING_KEYS)),
		]);
		const storedPrice = Number.parseInt(settings[GUEST_PDF_SETTING_KEYS.priceCents] ?? "", 10);
		return {
			...offer,
			configured: {
				priceCents: Number.isFinite(storedPrice) ? storedPrice : null,
				stripePriceId: settings[GUEST_PDF_SETTING_KEYS.stripePriceId] ?? null,
			},
		};
	}

	async updateOffer(input: AdminGuestPdfOfferInput): Promise<AdminGuestPdfOffer> {
		const stripePriceId = input.stripePriceId?.trim() || null;
		if (input.priceCents !== null) {
			if (!Number.isInteger(input.priceCents) || input.priceCents < 1) {
				throw new ValidationError("Le prix doit être supérieur à 0");
			}
			if (input.priceCents > MAX_PRICE_CENTS) {
				throw new ValidationError("Prix trop élevé");
			}
		}
		if (stripePriceId !== null && !/^price_[A-Za-z0-9]+$/.test(stripePriceId)) {
			throw new ValidationError("Identifiant de Price Stripe invalide (attendu : price_…)");
		}

		await appSettingService.set(
			GUEST_PDF_SETTING_KEYS.priceCents,
			input.priceCents === null ? null : String(input.priceCents),
		);
		await appSettingService.set(GUEST_PDF_SETTING_KEYS.stripePriceId, stripePriceId);
		return this.getOffer();
	}
}

export const adminGuestPdfOfferService = new AdminGuestPdfOfferService();
