import { z } from "zod";

/** Accord de l'acheteur (CGV + exécution immédiate) : contrôlé par `requireSalesConsent`. */
export const salesConsentSchema = z.object({
	termsAccepted: z.boolean(),
	immediateExecutionAccepted: z.boolean(),
	termsVersion: z.string().max(40),
});

export const createCreditPackCheckoutSchema = z.object({
	packId: z.string().min(1),
	/** Cases cochées avant paiement ; revérifiées par le service. */
	consent: salesConsentSchema,
	/** Code promo saisi (le serveur calcule le prix, jamais le client). */
	code: z.string().trim().max(40).optional(),
});

export const createTemplateUnlockCheckoutSchema = z.object({
	templateId: z.string().min(1),
	/** Cases cochées avant paiement ; revérifiées par le service. */
	consent: salesConsentSchema,
	/** Page où revenir après Stripe (chemin interne, ex. /cv/abc). Défaut : fiche du modèle. */
	returnPath: z
		.string()
		.regex(/^\/(?!\/)[\w\-/]{0,199}$/)
		.optional(),
	/** Code promo saisi (le serveur calcule le prix, jamais le client). */
	code: z.string().trim().max(40).optional(),
});

export const createCvSlotCheckoutSchema = z.object({
	/** Cases cochées avant paiement ; revérifiées par le service. */
	consent: salesConsentSchema,
	/** Page où revenir après Stripe (chemin interne). Défaut : /profile. */
	returnPath: z
		.string()
		.regex(/^\/(?!\/)[\w\-/]{0,199}$/)
		.optional(),
	/** Code promo saisi (le serveur calcule le prix, jamais le client). */
	code: z.string().trim().max(40).optional(),
});

export const guestOfferSchema = z.object({
	templateId: z.string().min(1),
});

/** Le CV est validé en détail par `cvSaveSchema` côté service. */
export const createGuestPdfCheckoutSchema = z.object({
	cv: z.unknown(),
	/** Cases cochées avant paiement ; revérifiées par le service. */
	consent: salesConsentSchema,
});

export const guestPdfTokenSchema = z.object({
	token: z.string().min(10).max(100),
});

export const buyCvSlotWithCreditsSchema = z.object({
	choice: z.enum(["free", "paid"]),
});

const promoCode = z.string().trim().max(40).optional();

export const quotePriceSchema = z.discriminatedUnion("kind", [
	z.object({ kind: z.literal("CREDIT_PACK"), itemId: z.string().min(1), code: promoCode }),
	z.object({ kind: z.literal("TEMPLATE_UNLOCK"), itemId: z.string().min(1), code: promoCode }),
	z.object({ kind: z.literal("CV_SLOT"), code: promoCode }),
]);

export const quotePacksSchema = z.object({ code: promoCode });
