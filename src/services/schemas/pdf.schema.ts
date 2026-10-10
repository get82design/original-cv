import { z } from "zod";

export const pdfSignatureVariantSchema = z.enum(["minimal", "band", "corners"]);

export const pdfStartInputSchema = z.object({
	cvId: z.string().min(1),
	variant: z.enum(["WITH_LOGO", "WITHOUT_LOGO"]),
	signatureVariant: pdfSignatureVariantSchema.optional(),
	primaryColorName: z.string().trim().min(1).max(64).optional(),
});

export const pdfStatusInputSchema = z.object({
	jobId: z.string().min(1),
});

export type PdfStartInput = z.infer<typeof pdfStartInputSchema>;
export type PdfStatusInput = z.infer<typeof pdfStatusInputSchema>;
