import { z } from "zod";

/** Source d'acquisition (UTM ou domaine du referrer) ; nettoyée côté serveur. */
export const acquisitionSchema = z.object({
	source: z.string().max(100).optional(),
	medium: z.string().max(100).optional(),
	campaign: z.string().max(100).optional(),
});

const emailSchema = z.string().trim().toLowerCase().email();

export const registerSchema = z.object({
	email: emailSchema,
	password: z.string().min(8),
	name: z.string().min(1).optional(),
	/** Acceptation CGU + politique de confidentialité (obligatoire à l’inscription). */
	acceptTerms: z.literal(true),
	acquisition: acquisitionSchema.optional(),
});

export const forgotPasswordSchema = z.object({
	email: emailSchema,
});

export const resetPasswordSchema = z.object({
	token: z.string().min(1),
	password: z.string().min(8),
});
