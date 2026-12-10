import { z } from "zod";
import {
	acquisitionSchema,
	forgotPasswordSchema,
	registerSchema,
	resetPasswordSchema,
} from "../../../src/services/schemas/auth.schema";
import { updateUserSchema } from "../../../src/services/schemas/user.schema";
import { userService } from "../../../src/services/user/userService";
import { protectedProcedure, publicProcedure, router } from "../trpc";

const consumeDownloadMetaSchema = z
	.object({
		cvId: z.string().min(1).optional(),
		templateId: z.string().min(1).optional(),
		primaryColorName: z.string().trim().min(1).max(64).optional(),
	})
	.optional();

const getDownloadStatusSchema = z
	.object({
		cvId: z.string().min(1).optional(),
	})
	.optional();

export const userRouter = router({
	me: protectedProcedure.query(({ ctx }) => userService.findById(ctx.session.user.id)),

	updateProfile: protectedProcedure
		.input(updateUserSchema)
		.mutation(({ input, ctx }) => userService.updateProfile(ctx.session.user.id, input)),

	/** Statut free/paid pour la modal de téléchargement (+ garde-fous CV) */
	getDownloadStatus: protectedProcedure
		.input(getDownloadStatusSchema)
		.query(({ ctx, input }) => userService.getDownloadStatus(ctx.session.user.id, input)),

	/** Export gratuit (avec logo) */
	consumeFreeDownload: protectedProcedure
		.input(consumeDownloadMetaSchema)
		.mutation(({ ctx, input }) => userService.consumeFreeDownload(ctx.session.user.id, input)),

	/** Export payant (sans logo) */
	consumePaidDownload: protectedProcedure
		.input(consumeDownloadMetaSchema)
		.mutation(({ ctx, input }) => userService.consumePaidDownload(ctx.session.user.id, input)),

	/** @deprecated alias de consumePaidDownload — garder pour compat */
	consumeDownloadCredit: protectedProcedure.mutation(({ ctx }) =>
		userService.consumeDownloadCredit(ctx.session.user.id),
	),

	incrementIaRequests: protectedProcedure.mutation(({ ctx }) =>
		userService.incrementIaRequests(ctx.session.user.id),
	),

	canCreateCv: protectedProcedure.query(({ ctx }) => userService.canCreateCv(ctx.session.user.id)),

	countUserCvs: protectedProcedure.query(({ ctx }) =>
		userService.countUserCvs(ctx.session.user.id),
	),

	register: publicProcedure.input(registerSchema).mutation(({ input }) =>
		userService.register({
			email: input.email,
			password: input.password,
			name: input.name ?? "",
			acquisition: input.acquisition,
		}),
	),

	/** Source d'un compte OAuth tout juste créé (posée une seule fois, voir le service). */
	recordAcquisition: protectedProcedure
		.input(acquisitionSchema)
		.mutation(({ ctx, input }) => userService.recordAcquisition(ctx.session.user.id, input)),

	forgotPassword: publicProcedure
		.input(forgotPasswordSchema)
		.mutation(({ input }) => userService.requestPasswordReset(input.email)),

	resetPassword: publicProcedure
		.input(resetPasswordSchema)
		.mutation(({ input }) =>
			userService.resetPassword({ token: input.token, password: input.password }),
		),

	/**
	 * Demande de suppression du compte (RGPD) : soft-delete, purge définitive après 30 j (CRON).
	 * Confirmation serveur : saisir exactement « SUPPRIMER ».
	 */
	deleteAccount: protectedProcedure
		.input(
			z.object({
				confirmation: z.string().trim().min(1).max(32),
			}),
		)
		.mutation(({ ctx, input }) =>
			userService.deleteAccount(ctx.session.user.id, input.confirmation),
		),
});

//! Retiré volontairement (à faire plus tard avec un adminProcedure / webhook) :

// all, byId, byEmail
// resetIaRequests, updateMaxCvs, updatePlan
// grantFreeDownload, grantPaidDownloadCredits — appelés côté service (pas exposés : abus)
