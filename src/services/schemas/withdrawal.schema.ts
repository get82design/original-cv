import { z } from "zod";
import { OrderKind, WithdrawalStatus } from "../../../generated/prisma/enums";

function isRealIsoDay(day: string): boolean {
	const date = new Date(`${day}T00:00:00.000Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

/** Déclaration de rétractation : l'achat est désigné par une commande, une référence, ou produit + date. */
export const submitWithdrawalSchema = z
	.object({
		/** Clé aléatoire du formulaire : un double envoi ne crée qu'une demande. */
		idempotencyKey: z.uuid(),
		firstName: z.string().trim().min(1, "Indiquez votre prénom").max(80, "Prénom trop long"),
		lastName: z.string().trim().min(1, "Indiquez votre nom").max(80, "Nom trop long"),
		email: z
			.string()
			.trim()
			.max(254, "Adresse e-mail trop longue")
			.pipe(z.email("Indiquez une adresse e-mail valide")),
		/** Commande choisie dans la liste (utilisateur connecté). */
		orderId: z.string().min(1).max(60).optional(),
		product: z.enum(OrderKind).optional(),
		purchaseDate: z
			.string()
			.regex(/^\d{4}-\d{2}-\d{2}$/, "Date d'achat invalide")
			.refine(isRealIsoDay, "Date d'achat invalide")
			.optional(),
		purchaseReference: z.string().trim().min(1).max(200, "Référence trop longue").optional(),
	})
	.refine((v) => v.orderId || v.purchaseReference || (v.product && v.purchaseDate), {
		message: "Indiquez le produit et la date d'achat, ou la référence de la commande",
	});

export type SubmitWithdrawalInput = z.infer<typeof submitWithdrawalSchema>;

export const listWithdrawalsSchema = z.object({
	status: z.enum(WithdrawalStatus).optional(),
	page: z.number().int().min(1).default(1),
	pageSize: z.number().int().min(1).max(50).default(20),
});

export const updateWithdrawalStatusSchema = z.object({
	id: z.string().min(1),
	status: z.enum(WithdrawalStatus),
});
