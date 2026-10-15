import { z } from "zod";

export const createCreditPackCheckoutSchema = z.object({
	packId: z.string().min(1),
});

export const createTemplateUnlockCheckoutSchema = z.object({
	templateId: z.string().min(1),
	/** Page où revenir après Stripe (chemin interne, ex. /cv/abc). Défaut : fiche du modèle. */
	returnPath: z
		.string()
		.regex(/^\/(?!\/)[\w\-/]{0,199}$/)
		.optional(),
});

export const createCvSlotCheckoutSchema = z.object({
	/** Page où revenir après Stripe (chemin interne). Défaut : /profile. */
	returnPath: z
		.string()
		.regex(/^\/(?!\/)[\w\-/]{0,199}$/)
		.optional(),
});

export const buyCvSlotWithCreditsSchema = z.object({
	choice: z.enum(["free", "paid"]),
});
