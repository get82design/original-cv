import { stripeCheckoutService } from "../../../src/services/billing/stripeCheckoutService";
import { createCreditPackCheckoutSchema } from "../../../src/services/schemas/billing.schema";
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
});
