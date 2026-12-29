import { z } from "zod";
import {
	AdminCreditKind,
	AiFeature,
	CreditSpendKind,
	CreditSpendMethod,
	DownloadVariant,
	OrderStatus,
	PlanRole,
	TemplateStyleCategory,
	UnlockMethod,
} from "../../../generated/prisma/enums";
import { adminAiService } from "../../../src/services/admin/adminAiService";
import { adminApiErrorService } from "../../../src/services/admin/adminApiErrorService";
import { adminCreditLogService } from "../../../src/services/admin/adminCreditLogService";
import { adminCreditPackService } from "../../../src/services/admin/adminCreditPackService";
import { adminCreditSpendService } from "../../../src/services/admin/adminCreditSpendService";
import { adminCvService } from "../../../src/services/admin/adminCvService";
import { adminCvSlotOfferService } from "../../../src/services/admin/adminCvSlotOfferService";
import {
	adminDashboardPeriodSchema,
	adminDashboardService,
} from "../../../src/services/admin/adminDashboardService";
import { adminDownloadService } from "../../../src/services/admin/adminDownloadService";
import { adminGuestPdfOfferService } from "../../../src/services/admin/adminGuestPdfOfferService";
import { adminOrderService } from "../../../src/services/admin/adminOrderService";
import { adminPromotionService } from "../../../src/services/admin/adminPromotionService";
import { adminRevenueBookService } from "../../../src/services/admin/adminRevenueBookService";
import { adminTemplateService } from "../../../src/services/admin/adminTemplateService";
import { adminUnlockService } from "../../../src/services/admin/adminUnlockService";
import { adminUserService } from "../../../src/services/admin/adminUserService";
import { adminWithdrawalService } from "../../../src/services/admin/adminWithdrawalService";
import { revenueBookRangeSchema } from "../../../src/services/admin/revenueBookPeriod";
import { aiBillingService } from "../../../src/services/ai/aiBillingService";
import { PREMIUM_OPTION_KEYS } from "../../../src/services/commons/premiumOptions";
import { ValidationError } from "../../../src/services/errors";
import {
	listWithdrawalsSchema,
	updateWithdrawalStatusSchema,
} from "../../../src/services/schemas/withdrawal.schema";
import { adminProcedure, router } from "../trpc";

const promotionFieldsSchema = {
	name: z.string().trim().min(1).max(120),
	discountType: z.enum(["PERCENT", "AMOUNT"]),
	/** % (1–100) ou centimes : borné aussi par le service */
	discountValue: z.number().int().min(1).max(100_000),
	targetKind: z.enum(["CREDIT_PACK", "TEMPLATE_UNLOCK", "CV_SLOT"]).nullable().optional(),
	targetId: z.string().trim().max(60).nullable().optional(),
	code: z.string().trim().max(40).nullable().optional(),
	startsAt: z.date().nullable().optional(),
	endsAt: z.date().nullable().optional(),
	maxRedemptions: z.number().int().min(1).max(10_000_000).nullable().optional(),
	maxPerUser: z.number().int().min(1).max(10_000).nullable().optional(),
	isActive: z.boolean().optional(),
};

export type { AdminDashboardPeriod } from "../../../src/services/admin/adminDashboardService";
export { adminDashboardPeriodSchema };

const unlockGiftsSchema = z
	.object({
		downloadCredits: z.number().int().min(0).max(10_000).optional(),
		freeDownloads: z.number().int().min(0).max(10_000).optional(),
	})
	.strict();

const updateTemplateCatalogSchema = z
	.object({
		id: z.string().min(1),
		isActive: z.boolean().optional(),
		isPremium: z.boolean().optional(),
		priceCents: z.number().int().min(0).max(100_000_000).nullable().optional(),
		priceCredits: z.number().int().min(0).max(10_000).nullable().optional(),
		stripePriceId: z.string().trim().max(120).nullable().optional(),
		isFeatured: z.boolean().optional(),
		styleCategory: z.nativeEnum(TemplateStyleCategory).optional(),
		sortOrder: z.number().int().min(0).max(10_000).optional(),
		unlockGifts: unlockGiftsSchema.nullable().optional(),
		capabilities: z.array(z.enum(PREMIUM_OPTION_KEYS)).max(20).nullable().optional(),
	})
	.refine(
		(v) =>
			typeof v.isActive === "boolean" ||
			typeof v.isPremium === "boolean" ||
			v.priceCents !== undefined ||
			v.priceCredits !== undefined ||
			v.stripePriceId !== undefined ||
			typeof v.isFeatured === "boolean" ||
			typeof v.styleCategory === "string" ||
			typeof v.sortOrder === "number" ||
			v.unlockGifts !== undefined ||
			v.capabilities !== undefined,
		{ message: "Au moins un champ catalogue à mettre à jour" },
	);

const updateUserInputSchema = z
	.object({
		id: z.string().min(1),
		isActive: z.boolean().optional(),
		downloadCredits: z.number().int().min(0).max(10_000).optional(),
		freeDownloadsRemaining: z.number().int().min(0).max(10_000).optional(),
		plan: z.nativeEnum(PlanRole).optional(),
		subscriptionEnd: z.date().nullable().optional(),
	})
	.refine(
		(v) =>
			typeof v.isActive === "boolean" ||
			typeof v.downloadCredits === "number" ||
			typeof v.freeDownloadsRemaining === "number" ||
			v.plan != null ||
			v.subscriptionEnd !== undefined,
		{ message: "Au moins un champ à mettre à jour" },
	);

/**
 * Dashboard admin — users, CV, downloads, IA, erreurs, ventes, funnel par cohorte.
 * Les visites avant inscription ne sont pas mesurées.
 */
export const adminRouter = router({
	dashboardOverview: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
			}),
		)
		.query(async ({ input }) => {
			const [users, accountDeletions, cvs, downloads, ai, apiErrors, sales, funnel, acquisition] =
				await Promise.all([
					adminDashboardService.getUserStats(input.period),
					adminDashboardService.getAccountDeletionStats(input.period),
					adminDashboardService.getCvStats(input.period),
					adminDashboardService.getDownloadStats(input.period),
					adminDashboardService.getAiStats(input.period),
					adminDashboardService.getApiErrorStats(input.period),
					adminDashboardService.getSalesStats(input.period),
					adminDashboardService.getFunnelStats(input.period),
					adminDashboardService.getAcquisitionStats(input.period),
				]);

			return {
				period: input.period,
				users,
				accountDeletions,
				cvs,
				downloads,
				ai,
				apiErrors,
				sales,
				funnel,
				acquisition,
			};
		}),

	listUsers: adminProcedure
		.input(
			z.object({
				search: z.string().trim().max(120).optional(),
				isActive: z.boolean().optional(),
				plan: z.nativeEnum(PlanRole).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminUserService.listUsers(input)),

	getUser: adminProcedure
		.input(z.object({ id: z.string().min(1) }))
		.query(({ input }) => adminUserService.getUserDetail(input.id)),

	updateUser: adminProcedure.input(updateUserInputSchema).mutation(async ({ ctx, input }) => {
		if (input.isActive === false && ctx.session?.user.id === input.id) {
			throw new ValidationError("Impossible de désactiver votre propre compte");
		}

		const { id, ...patch } = input;
		return adminUserService.updateUser(id, patch, ctx.session?.user.id ?? "");
	}),

	softResetUser: adminProcedure
		.input(z.object({ id: z.string().min(1) }))
		.mutation(({ ctx, input }) =>
			adminUserService.softResetUser(input.id, ctx.session?.user.id ?? ""),
		),

	unlockTemplateForUser: adminProcedure
		.input(
			z.object({
				userId: z.string().min(1),
				templateId: z.string().min(1),
			}),
		)
		.mutation(({ input }) => adminUnlockService.unlockForUser(input.userId, input.templateId)),

	listDownloads: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
				variant: z.nativeEnum(DownloadVariant).optional(),
				search: z.string().trim().max(120).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminDownloadService.listDownloads(input)),

	listCvs: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
				templateId: z.string().min(1).optional(),
				primaryColorName: z.string().min(1).max(64).optional(),
				search: z.string().trim().max(120).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminCvService.listCvs(input)),

	listCvFilters: adminProcedure.query(() => adminCvService.listFilters()),

	listTopTemplates: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
				sortBy: z
					.enum([
						"popularityScore",
						"unlockCount",
						"cvCount",
						"downloadCount",
						"freeDownloadCount",
						"paidDownloadCount",
					])
					.default("popularityScore"),
			}),
		)
		.query(({ input }) => adminCvService.listTopTemplates(input)),

	listUnlocks: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
				method: z.nativeEnum(UnlockMethod).optional(),
				templateId: z.string().min(1).optional(),
				search: z.string().trim().max(120).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminUnlockService.listUnlocks(input)),

	listTopColors: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
			}),
		)
		.query(({ input }) => adminCvService.listTopColors(input)),

	listTemplates: adminProcedure
		.input(
			z.object({
				search: z.string().trim().max(120).optional(),
				isActive: z.boolean().optional(),
				isPremium: z.boolean().optional(),
				isFeatured: z.boolean().optional(),
				styleCategory: z.nativeEnum(TemplateStyleCategory).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminTemplateService.listTemplates(input)),

	getTemplate: adminProcedure
		.input(z.object({ id: z.string().min(1) }))
		.query(({ input }) => adminTemplateService.getTemplate(input.id)),

	updateTemplateCatalog: adminProcedure.input(updateTemplateCatalogSchema).mutation(({ input }) => {
		const { id, ...patch } = input;
		return adminTemplateService.updateCatalog(id, patch);
	}),

	listAiEvents: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
				feature: z.nativeEnum(AiFeature).optional(),
				search: z.string().trim().max(120).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminAiService.listAiEvents(input)),

	listAiFeaturePrices: adminProcedure.query(() => aiBillingService.listPrices()),

	upsertAiFeaturePrice: adminProcedure
		.input(
			z.object({
				feature: z.enum([
					"REVIEW_CV",
					"REWRITE_SECTION",
					"COVER_LETTER",
					"MATCH_JOB",
					"MATCH_ROME_FICHE",
				]),
				costFree: z.number().int().min(1).max(100).nullable(),
				costPaid: z.number().int().min(1).max(100).nullable(),
			}),
		)
		.mutation(({ input }) => aiBillingService.upsertPrice(input)),

	listCreditPacks: adminProcedure
		.input(
			z
				.object({
					activeOnly: z.boolean().optional(),
				})
				.optional(),
		)
		.query(({ input }) => adminCreditPackService.listPacks(input ?? undefined)),

	createCreditPack: adminProcedure
		.input(
			z.object({
				name: z.string().trim().min(1).max(120),
				description: z.string().trim().max(500).nullable().optional(),
				priceCents: z.number().int().min(0).max(100_000_000),
				downloadCredits: z.number().int().min(1).max(10_000),
				freeDownloads: z.number().int().min(0).max(10_000).optional(),
				sortOrder: z.number().int().min(0).max(10_000).optional(),
				isActive: z.boolean().optional(),
				stripePriceId: z.string().trim().max(120).nullable().optional(),
			}),
		)
		.mutation(({ input }) => adminCreditPackService.createPack(input)),

	updateCreditPack: adminProcedure
		.input(
			z.object({
				id: z.string().min(1),
				name: z.string().trim().min(1).max(120).optional(),
				description: z.string().trim().max(500).nullable().optional(),
				priceCents: z.number().int().min(0).max(100_000_000).optional(),
				downloadCredits: z.number().int().min(1).max(10_000).optional(),
				freeDownloads: z.number().int().min(0).max(10_000).optional(),
				sortOrder: z.number().int().min(0).max(10_000).optional(),
				isActive: z.boolean().optional(),
				stripePriceId: z.string().trim().max(120).nullable().optional(),
			}),
		)
		.mutation(({ input }) => {
			const { id, ...patch } = input;
			return adminCreditPackService.updatePack(id, patch);
		}),

	deleteCreditPack: adminProcedure
		.input(z.object({ id: z.string().min(1) }))
		.mutation(async ({ input }) => {
			await adminCreditPackService.deletePack(input.id);
			return { ok: true as const };
		}),

	getCvSlotOffer: adminProcedure.query(() => adminCvSlotOfferService.getOffer()),

	updateCvSlotOffer: adminProcedure
		.input(
			z.object({
				priceCents: z.number().int().min(1).max(100_000).nullable(),
				stripePriceId: z.string().trim().max(120).nullable(),
				costPaidCredits: z.number().int().min(1).max(1_000).nullable(),
				costFreeCredits: z.number().int().min(1).max(1_000).nullable(),
			}),
		)
		.mutation(({ input }) => adminCvSlotOfferService.updateOffer(input)),

	getGuestPdfOffer: adminProcedure.query(() => adminGuestPdfOfferService.getOffer()),

	updateGuestPdfOffer: adminProcedure
		.input(
			z.object({
				priceCents: z.number().int().min(1).max(100_000).nullable(),
				stripePriceId: z.string().trim().max(120).nullable(),
			}),
		)
		.mutation(({ input }) => adminGuestPdfOfferService.updateOffer(input)),

	listApiErrors: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
				code: z.string().trim().max(80).optional(),
				path: z.string().trim().max(200).optional(),
				search: z.string().trim().max(120).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminApiErrorService.listApiErrors(input)),

	listPromotions: adminProcedure.query(() => adminPromotionService.list()),

	createPromotion: adminProcedure
		.input(z.object({ scope: z.enum(["ITEM", "SITE", "CODE"]), ...promotionFieldsSchema }))
		.mutation(({ input }) => adminPromotionService.create(input)),

	updatePromotion: adminProcedure
		.input(
			z.object({ id: z.string().min(1) }).extend(z.object(promotionFieldsSchema).partial().shape),
		)
		.mutation(({ input }) => {
			const { id, ...patch } = input;
			return adminPromotionService.update(id, patch);
		}),

	listOrders: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
				status: z.nativeEnum(OrderStatus).optional(),
				search: z.string().trim().max(120).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminOrderService.listOrders(input)),

	/** Demandes de rétractation : suivi seulement, aucun remboursement déclenché. */
	listWithdrawals: adminProcedure
		.input(listWithdrawalsSchema)
		.query(({ input }) => adminWithdrawalService.list(input)),

	updateWithdrawalStatus: adminProcedure
		.input(updateWithdrawalStatusSchema)
		.mutation(({ input }) => adminWithdrawalService.updateStatus(input.id, input.status)),

	/** Livre des recettes d'une période (heure de Paris) : totaux + CSV. */
	exportRevenueBook: adminProcedure
		.input(revenueBookRangeSchema)
		.query(({ input }) => adminRevenueBookService.exportCsv(input)),

	listCreditSpends: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
				kind: z.nativeEnum(CreditSpendKind).optional(),
				method: z.nativeEnum(CreditSpendMethod).optional(),
				search: z.string().trim().max(120).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminCreditSpendService.listSpends(input)),

	listCreditLogs: adminProcedure
		.input(
			z.object({
				period: adminDashboardPeriodSchema.default("7d"),
				kind: z.nativeEnum(AdminCreditKind).optional(),
				search: z.string().trim().max(120).optional(),
				page: z.number().int().min(1).default(1),
				pageSize: z.number().int().min(1).max(50).default(20),
			}),
		)
		.query(({ input }) => adminCreditLogService.listCreditLogs(input)),
});
