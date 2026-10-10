import { pdfJobService } from "../../../src/services/pdf/pdfJobService";
import {
	pdfStartInputSchema,
	pdfStatusInputSchema,
} from "../../../src/services/schemas/pdf.schema";
import { protectedProcedure, router } from "../trpc";

export const pdfRouter = router({
	/** Lance une génération PDF async (Fake ou Browserless selon env). */
	start: protectedProcedure.input(pdfStartInputSchema).mutation(({ ctx, input }) =>
		pdfJobService.start(ctx.session.user.id, {
			cvId: input.cvId,
			variant: input.variant,
			...(input.signatureVariant !== undefined ? { signatureVariant: input.signatureVariant } : {}),
			...(input.primaryColorName !== undefined ? { primaryColorName: input.primaryColorName } : {}),
		}),
	),

	/** Polling du job ; relance le process si encore PENDING. */
	status: protectedProcedure
		.input(pdfStatusInputSchema)
		.query(({ ctx, input }) => pdfJobService.getStatus(ctx.session.user.id, input.jobId)),
});
