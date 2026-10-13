import { stripeCheckoutService } from "../../../src/services/billing/stripeCheckoutService";
import {
	createCreditPackCheckoutSchema,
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
