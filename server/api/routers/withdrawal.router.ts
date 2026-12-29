import { withdrawalService } from "../../../src/services/billing/withdrawalService";
import { submitWithdrawalSchema } from "../../../src/services/schemas/withdrawal.schema";
import { protectedProcedure, publicProcedure, router } from "../trpc";

/** Rétractation en ligne : ouverte à tous (compte facultatif), protégée par rate-limit. */
export const withdrawalRouter = router({
	listMyOrders: protectedProcedure.query(({ ctx }) =>
		withdrawalService.listMyOrders(ctx.session.user.id),
	),

	submit: publicProcedure.input(submitWithdrawalSchema).mutation(({ ctx, input }) =>
		withdrawalService.submit(input, {
			userId: ctx.session?.user.id,
			clientKey: ctx.clientIp ?? "unknown",
		}),
	),
});
