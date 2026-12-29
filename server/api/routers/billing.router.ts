import { cvSlotCreditService } from "../../../src/services/billing/cvSlotCreditService";
import { priceQuoteService } from "../../../src/services/billing/priceQuoteService";
import { stripeCheckoutService } from "../../../src/services/billing/stripeCheckoutService";
import { getCvSlotOffer } from "../../../src/services/commons/cvSlots";
import {
	buyCvSlotWithCreditsSchema,
	createCreditPackCheckoutSchema,
	createCvSlotCheckoutSchema,
	createTemplateUnlockCheckoutSchema,
	quotePacksSchema,
	quotePriceSchema,
} from "../../../src/services/schemas/billing.schema";
import { userService } from "../../../src/services/user/userService";
import { protectedProcedure, router } from "../trpc";

export const billingRouter = router({
	listPurchasablePacks: protectedProcedure.query(() =>
		stripeCheckoutService.listPurchasablePacks(),
	),

	/** Prix affiché pour ce compte (promos appliquées côté serveur, code validé). */
	quotePrice: protectedProcedure
		.input(quotePriceSchema)
		.query(({ ctx, input }) => priceQuoteService.quoteItem(ctx.session.user.id, input)),

	quotePacks: protectedProcedure
		.input(quotePacksSchema)
		.query(({ ctx, input }) => priceQuoteService.quotePacks(ctx.session.user.id, input.code)),

	createCreditPackCheckout: protectedProcedure
		.input(createCreditPackCheckoutSchema)
		.mutation(({ ctx, input }) =>
			stripeCheckoutService.createCreditPackCheckout(
				ctx.session.user.id,
				input.packId,
				input.consent,
				input.code,
			),
		),

	/** Offre d'emplacement CV : prix d'affichage + achat ouvert (Price Stripe configuré). */
	getCvSlotOffer: protectedProcedure.query(async ({ ctx }) => {
		const userId = ctx.session.user.id;
		const [offer, credits, quota] = await Promise.all([
			getCvSlotOffer(),
			cvSlotCreditService.getOptions(userId),
			userService.getCvQuota(userId),
		]);
		return {
			priceCents: offer.priceCents,
			available: offer.stripePriceId !== null,
			...credits,
			cvUsed: quota.used,
			cvLimit: quota.limit,
		};
	}),

	buyCvSlotWithCredits: protectedProcedure
		.input(buyCvSlotWithCreditsSchema)
		.mutation(({ ctx, input }) =>
			cvSlotCreditService.buyWithCredits(ctx.session.user.id, input.choice),
		),

	createCvSlotCheckout: protectedProcedure
		.input(createCvSlotCheckoutSchema)
		.mutation(({ ctx, input }) =>
			stripeCheckoutService.createCvSlotCheckout(
				ctx.session.user.id,
				input.consent,
				input.returnPath,
				input.code,
			),
		),

	createTemplateUnlockCheckout: protectedProcedure
		.input(createTemplateUnlockCheckoutSchema)
		.mutation(({ ctx, input }) =>
			stripeCheckoutService.createTemplateUnlockCheckout(
				ctx.session.user.id,
				input.templateId,
				input.consent,
				input.returnPath,
				input.code,
			),
		),
});
