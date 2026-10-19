import { appSettingService } from "../commons/appSettingService";
import { CV_SLOT_SETTING_KEYS, type CvSlotOffer, getCvSlotOffer } from "../commons/cvSlots";
import { ValidationError } from "../errors";

export type AdminCvSlotOffer = CvSlotOffer & {
	/** Valeurs posées en admin (null = repli sur l'env / le défaut / option non proposée). */
	configured: { priceCents: number | null; stripePriceId: string | null };
};

export type AdminCvSlotOfferInput = {
	/** Prix d'affichage en centimes ; null = retour au défaut / env. */
	priceCents: number | null;
	/** Price Stripe (`price_…`) ; null ou vide = retour à l'env. */
	stripePriceId: string | null;
	/** Prix en crédits payants ; null = option non proposée. */
	costPaidCredits: number | null;
	/** Prix en crédits gratuits ; null = option non proposée. */
	costFreeCredits: number | null;
};

const MAX_PRICE_CENTS = 100_000;
const MAX_CREDITS = 1_000;

function assertCredits(value: number | null, label: string) {
	if (value !== null && (!Number.isInteger(value) || value < 1 || value > MAX_CREDITS)) {
		throw new ValidationError(`${label} : entier entre 1 et ${MAX_CREDITS}, ou vide`);
	}
}

export class AdminCvSlotOfferService {
	async getOffer(): Promise<AdminCvSlotOffer> {
		const [offer, settings] = await Promise.all([
			getCvSlotOffer(),
			appSettingService.getMany(Object.values(CV_SLOT_SETTING_KEYS)),
		]);
		const storedPrice = Number.parseInt(settings[CV_SLOT_SETTING_KEYS.priceCents] ?? "", 10);
		return {
			...offer,
			configured: {
				priceCents: Number.isFinite(storedPrice) ? storedPrice : null,
				stripePriceId: settings[CV_SLOT_SETTING_KEYS.stripePriceId] ?? null,
			},
		};
	}

	async updateOffer(input: AdminCvSlotOfferInput): Promise<AdminCvSlotOffer> {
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
		assertCredits(input.costPaidCredits, "Prix en crédits payants");
		assertCredits(input.costFreeCredits, "Prix en crédits gratuits");

		const toText = (value: number | null) => (value === null ? null : String(value));
		await appSettingService.set(CV_SLOT_SETTING_KEYS.priceCents, toText(input.priceCents));
		await appSettingService.set(CV_SLOT_SETTING_KEYS.stripePriceId, stripePriceId);
		await appSettingService.set(
			CV_SLOT_SETTING_KEYS.costPaidCredits,
			toText(input.costPaidCredits),
		);
		await appSettingService.set(
			CV_SLOT_SETTING_KEYS.costFreeCredits,
			toText(input.costFreeCredits),
		);
		return this.getOffer();
	}
}

export const adminCvSlotOfferService = new AdminCvSlotOfferService();
