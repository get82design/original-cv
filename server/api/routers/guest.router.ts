import { guestPdfService } from "../../../src/services/billing/guestPdfService";
import {
	createGuestPdfCheckoutSchema,
	guestOfferSchema,
	guestPdfTokenSchema,
} from "../../../src/services/schemas/billing.schema";
import { publicProcedure, router } from "../trpc";

/** Achat d'une impression sans compte : tout est public, protégé par jeton secret et rate-limit. */
export const guestRouter = router({
	getOffer: publicProcedure
		.input(guestOfferSchema)
		.query(({ input }) => guestPdfService.getOffer(input.templateId)),

	createCheckout: publicProcedure
		.input(createGuestPdfCheckoutSchema)
		.mutation(({ ctx, input }) =>
			guestPdfService.createCheckout(input.cv, ctx.clientIp ?? "unknown", input.consent),
		),

	status: publicProcedure
		.input(guestPdfTokenSchema)
		.query(({ input }) => guestPdfService.getStatus(input.token)),

	retry: publicProcedure
		.input(guestPdfTokenSchema)
		.mutation(({ input }) => guestPdfService.retry(input.token)),
});
