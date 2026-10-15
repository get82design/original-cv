import { stripeCheckoutService } from "../../../src/services/billing/stripeCheckoutService";
import { cvSlotCreditService } from "../../../src/services/billing/cvSlotCreditService";
import { getCvSlotOffer } from "../../../src/services/commons/cvSlots";
import { userService } from "../../../src/services/user/userService";
import {
	buyCvSlotWithCreditsSchema,
	createCreditPackCheckoutSchema,
	createCvSlotCheckoutSchema,
	createTemplateUnlockCheckoutSchema,
} from "../../../src/services/schemas/billing.schema";
import { protectedProcedure, router } from "../trpc";

export const billingRouter = router({
	listPurchasablePacks: protectedProcedure.query(() =>
		stripeCheckoutService.listPurchasablePacks(),
	),

	createCreditPackCheckout: protectedProcedure
		.input(createCreditPackCheckoutSchema)
		.mutation(({ ctx, input }) =>
			stripeCheckoutService.createCreditPackCheckout(ctx.session.user.id, input.packId),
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
			stripeCheckoutService.createCvSlotCheckout(ctx.session.user.id, input.returnPath),
		),

	createTemplateUnlockCheckout: protectedProcedure
		.input(createTemplateUnlockCheckoutSchema)
		.mutation(({ ctx, input }) =>
			stripeCheckoutService.createTemplateUnlockCheckout(
				ctx.session.user.id,
				input.templateId,
				input.returnPath,
			),
		),
});
