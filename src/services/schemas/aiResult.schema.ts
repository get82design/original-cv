import { z } from "zod";
import { cvCoverLetterSchema } from "./cvCoverLetter.schema";
import { cvMatchJobSchema } from "./cvMatchJob.schema";
import { cvReviewSchema } from "./cvReview.schema";
import { cvRewriteSectionSchema, cvRewriteSectionTypeSchema } from "./cvRewriteSection.schema";

/** Features dont la sortie est conservée (toutes les actions IA payantes). */
export const aiResultFeatureSchema = z.enum([
	"REVIEW_CV",
	"REWRITE_SECTION",
	"COVER_LETTER",
	"MATCH_JOB",
	"MATCH_ROME_FICHE",
]);

export type AiResultFeature = z.infer<typeof aiResultFeatureSchema>;

/** Reformulation : on garde la section visée pour pouvoir réappliquer l’aperçu. */
export const aiRewriteResultSchema = z.object({
	sectionType: cvRewriteSectionTypeSchema,
	sectionLabel: z.string().trim().min(1).max(120),
	rewrite: cvRewriteSectionSchema,
});

export type AiRewriteResult = z.infer<typeof aiRewriteResultSchema>;

/** Forme de `AiResult.payload` selon la feature. */
export const aiResultPayloadSchemas = {
	REVIEW_CV: cvReviewSchema,
	REWRITE_SECTION: aiRewriteResultSchema,
	COVER_LETTER: cvCoverLetterSchema,
	MATCH_JOB: cvMatchJobSchema,
	MATCH_ROME_FICHE: cvMatchJobSchema,
} as const satisfies Record<AiResultFeature, z.ZodType>;

export type AiResultPayloadMap = {
	[K in AiResultFeature]: z.infer<(typeof aiResultPayloadSchemas)[K]>;
};

/** Résultat tel que renvoyé au client (payload déjà validé). */
export type AiResultDto = {
	[K in AiResultFeature]: {
		id: string;
		feature: K;
		title: string;
		createdAt: Date;
		appliedAt: Date | null;
		payload: AiResultPayloadMap[K];
	};
}[AiResultFeature];
