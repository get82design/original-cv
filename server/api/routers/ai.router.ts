import { z } from "zod";
import { assertCvImportQuota } from "../../../src/services/ai/cvImportQuota";
import {
	aiBillingService,
	type BillableAiFeature,
} from "../../../src/services/ai/aiBillingService";
import { cvImportService } from "../../../src/services/ai/cvImportService";
import { aiResultService } from "../../../src/services/ai/aiResultService";
import { geminiService } from "../../../src/services/ai/geminiService";
import { CancelledError } from "../../../src/services/errors";
import { cvRewriteSectionTypeSchema } from "../../../src/services/schemas/cvRewriteSection.schema";
import { userService } from "../../../src/services/user/userService";
import { protectedProcedure, router } from "../trpc";

const aiPaymentChoiceSchema = z.enum(["free", "paid"]);

/** CV auquel rattacher le résultat conservé ; absent = CV pas encore enregistré. */
const cvIdSchema = z.string().trim().min(1).max(64).optional();

const billableFeatureSchema = z.enum([
	"REVIEW_CV",
	"REWRITE_SECTION",
	"COVER_LETTER",
	"MATCH_JOB",
	"MATCH_ROME_FICHE",
]);

/**
 * Import PDF : gratuit plafonné (assertCvImportQuota).
 * Review / rewrite : débit crédits (free ou paid) au choix user.
 */
export const aiRouter = router({
	/** Valide la clé Google AI Studio (server-only). */
	ping: protectedProcedure.query(() => geminiService.ping()),

	/** Prix + soldes pour le dialog de choix free / paid. */
	getBillingOptions: protectedProcedure
		.input(z.object({ feature: billableFeatureSchema }))
		.query(({ ctx, input }) =>
			aiBillingService.getBillingOptions(ctx.session.user.id, input.feature as BillableAiFeature),
		),

	/** Tarifs crédits des services IA (hors import) — affichage catalogue. */
	listFeaturePrices: protectedProcedure.query(() => aiBillingService.listPrices()),

	/**
	 * Import CV depuis un PDF (base64) → draft Zod.
	 * Gratuit, plafonné (2/24h, 5/7j, 10/30j) — check avant Gemini.
	 */
	importCvFromPdf: protectedProcedure
		.input(
			z.object({
				pdfBase64: z.string().min(1),
				maxPages: z.number().int().min(1).max(5).optional(),
			}),
		)
		.mutation(async ({ ctx, input, signal }) => {
			await assertCvImportQuota(ctx.session.user.id);
			const bytes = Uint8Array.from(Buffer.from(input.pdfBase64, "base64"));
			const result = await cvImportService.importCvFromPdf(bytes, {
				maxPages: input.maxPages ?? 3,
				...(signal ? { signal } : {}),
			});
			// Annulé juste avant la réponse : l’utilisateur ne la verra pas, on ne la décompte pas.
			if (signal?.aborted) throw new CancelledError();
			await userService.logAiUsage(ctx.session.user.id, "IMPORT_CV");
			return result;
		}),

	/**
	 * Relecture générale IA — le client envoie le CV déjà aplati en texte.
	 */
	reviewCv: protectedProcedure
		.input(
			z.object({
				cvText: z.string().trim().min(1).max(50_000),
				paymentMethod: aiPaymentChoiceSchema,
				cvId: cvIdSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			await aiResultService.assertCvOwned(userId, input.cvId);
			await aiBillingService.assertCanPay(userId, "REVIEW_CV", input.paymentMethod);
			const review = await geminiService.reviewCv(input.cvText);
			const { result } = await aiBillingService.consumeAndLog({
				userId,
				feature: "REVIEW_CV",
				choice: input.paymentMethod,
				result: {
					cvId: input.cvId ?? null,
					feature: "REVIEW_CV",
					title: "Relecture générale",
					payload: review,
				},
			});
			return { review, result };
		}),

	/**
	 * Reformulation d’une section — le client envoie le texte source extrait.
	 */
	rewriteSection: protectedProcedure
		.input(
			z.object({
				sectionType: cvRewriteSectionTypeSchema,
				sectionLabel: z.string().trim().min(1).max(120),
				sourceText: z.string().trim().min(1).max(50_000),
				paymentMethod: aiPaymentChoiceSchema,
				cvId: cvIdSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			await aiResultService.assertCvOwned(userId, input.cvId);
			await aiBillingService.assertCanPay(userId, "REWRITE_SECTION", input.paymentMethod);
			const rewrite = await geminiService.rewriteSection({
				sectionType: input.sectionType,
				sectionLabel: input.sectionLabel,
				sourceText: input.sourceText,
			});
			const { result } = await aiBillingService.consumeAndLog({
				userId,
				feature: "REWRITE_SECTION",
				choice: input.paymentMethod,
				detail: input.sectionLabel,
				result: {
					cvId: input.cvId ?? null,
					feature: "REWRITE_SECTION",
					title: `Reformulation · ${input.sectionLabel}`,
					payload: {
						sectionType: input.sectionType,
						sectionLabel: input.sectionLabel,
						rewrite,
					},
				},
			});
			return { rewrite, result };
		}),

	/**
	 * Lettre de motivation IA — CV aplati + ciblage optionnel (entreprise / poste / annonce).
	 */
	coverLetter: protectedProcedure
		.input(
			z.object({
				cvText: z.string().trim().min(1).max(50_000),
				paymentMethod: aiPaymentChoiceSchema,
				companyName: z.string().trim().max(120).optional(),
				jobTitle: z.string().trim().max(120).optional(),
				jobOffer: z.string().trim().max(10_000).optional(),
				cvId: cvIdSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			await aiResultService.assertCvOwned(userId, input.cvId);
			await aiBillingService.assertCanPay(userId, "COVER_LETTER", input.paymentMethod);
			const coverLetter = await geminiService.coverLetter({
				cvText: input.cvText,
				...(input.companyName ? { companyName: input.companyName } : {}),
				...(input.jobTitle ? { jobTitle: input.jobTitle } : {}),
				...(input.jobOffer ? { jobOffer: input.jobOffer } : {}),
			});
			const detailParts = [input.jobTitle, input.companyName].filter(Boolean);
			const target = input.companyName || input.jobTitle;
			const { result } = await aiBillingService.consumeAndLog({
				userId,
				feature: "COVER_LETTER",
				choice: input.paymentMethod,
				...(detailParts.length > 0 ? { detail: detailParts.join(" · ") } : {}),
				result: {
					cvId: input.cvId ?? null,
					feature: "COVER_LETTER",
					title: target ? `Lettre · ${target}` : "Lettre de motivation",
					payload: coverLetter,
				},
			});
			return { coverLetter, result };
		}),

	/**
	 * Comparaison CV ↔ annonce — CV aplati + texte d’offre obligatoire.
	 */
	matchJob: protectedProcedure
		.input(
			z.object({
				cvText: z.string().trim().min(1).max(50_000),
				paymentMethod: aiPaymentChoiceSchema,
				jobOffer: z.string().trim().min(1).max(10_000),
				companyName: z.string().trim().max(120).optional(),
				jobTitle: z.string().trim().max(120).optional(),
				cvId: cvIdSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			await aiResultService.assertCvOwned(userId, input.cvId);
			await aiBillingService.assertCanPay(userId, "MATCH_JOB", input.paymentMethod);
			const match = await geminiService.matchJob({
				cvText: input.cvText,
				jobOffer: input.jobOffer,
				...(input.companyName ? { companyName: input.companyName } : {}),
				...(input.jobTitle ? { jobTitle: input.jobTitle } : {}),
			});
			const detailParts = [input.jobTitle, input.companyName].filter(Boolean);
			const target = input.companyName || input.jobTitle;
			const { result } = await aiBillingService.consumeAndLog({
				userId,
				feature: "MATCH_JOB",
				choice: input.paymentMethod,
				...(detailParts.length > 0 ? { detail: detailParts.join(" · ") } : {}),
				result: {
					cvId: input.cvId ?? null,
					feature: "MATCH_JOB",
					title: target ? `Match · ${target}` : "Comparaison annonce",
					payload: match,
				},
			});
			return { match, result };
		}),

	/**
	 * Comparaison CV ↔ fiche métier ROME — CV aplati + texte fiche.
	 */
	matchRomeFiche: protectedProcedure
		.input(
			z.object({
				cvText: z.string().trim().min(1).max(50_000),
				paymentMethod: aiPaymentChoiceSchema,
				ficheText: z.string().trim().min(1).max(30_000),
				codeRome: z.string().trim().max(8).optional(),
				libelleRome: z.string().trim().max(200).optional(),
				cvId: cvIdSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
			await aiResultService.assertCvOwned(userId, input.cvId);
			await aiBillingService.assertCanPay(userId, "MATCH_ROME_FICHE", input.paymentMethod);
			const match = await geminiService.matchRomeFiche({
				cvText: input.cvText,
				ficheText: input.ficheText,
				...(input.codeRome ? { codeRome: input.codeRome } : {}),
				...(input.libelleRome ? { libelleRome: input.libelleRome } : {}),
			});
			const detailParts = [input.codeRome, input.libelleRome].filter(Boolean);
			const { result } = await aiBillingService.consumeAndLog({
				userId,
				feature: "MATCH_ROME_FICHE",
				choice: input.paymentMethod,
				...(detailParts.length > 0 ? { detail: detailParts.join(" · ") } : {}),
				result: {
					cvId: input.cvId ?? null,
					feature: "MATCH_ROME_FICHE",
					title: input.libelleRome ? `Fiche · ${input.libelleRome}` : "Fiche métier",
					payload: match,
				},
			});
			return { match, result };
		}),

	/** Résultats conservés d’un CV (récents d’abord). Sans `cvId` : CV pas encore enregistré. */
	listResults: protectedProcedure
		.input(z.object({ cvId: cvIdSchema }))
		.query(({ ctx, input }) => aiResultService.list(ctx.session.user.id, input.cvId ?? null)),

	deleteResult: protectedProcedure
		.input(z.object({ id: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			await aiResultService.delete(ctx.session.user.id, input.id);
			return { ok: true };
		}),

	clearResults: protectedProcedure
		.input(z.object({ cvId: cvIdSchema }))
		.mutation(async ({ ctx, input }) => {
			await aiResultService.clear(ctx.session.user.id, input.cvId ?? null);
			return { ok: true };
		}),

	/** CV neuf enregistré : rattache les résultats déjà générés (sans CV) à ce CV. */
	attachResults: protectedProcedure
		.input(
			z.object({
				cvId: z.string().trim().min(1).max(64),
				ids: z.array(z.string().min(1)).max(100),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await aiResultService.attachToCv(ctx.session.user.id, input.cvId, input.ids);
			return { ok: true };
		}),

	markRewriteApplied: protectedProcedure
		.input(z.object({ id: z.string().min(1) }))
		.mutation(async ({ ctx, input }) => {
			await aiResultService.markRewriteApplied(ctx.session.user.id, input.id);
			return { ok: true };
		}),
});
