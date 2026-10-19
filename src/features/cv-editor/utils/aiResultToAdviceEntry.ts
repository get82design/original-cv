import type { AiAdviceEntry } from "@/features/cv-editor/component/context/AiAdviceContext";
import type { AiResultFeature, AiResultPayloadMap } from "@/services/schemas/aiResult.schema";
import type { CvMatchJob } from "@/services/schemas/cvMatchJob.schema";
import type { CvReview } from "@/services/schemas/cvReview.schema";

/** Résultat conservé côté serveur (ou tout juste généré), quelle que soit la feature. */
export type AiResultLike = {
	[K in AiResultFeature]: {
		id: string;
		feature: K;
		title: string;
		createdAt: Date | number;
		appliedAt?: Date | null | undefined;
		payload: AiResultPayloadMap[K];
	};
}[AiResultFeature];

/** Listes vides (nouveaux tableaux à chaque appel : l’entrée peut être modifiée plus tard). */
const emptyLists = () => ({
	strengths: [] as string[],
	improvements: [] as CvReview["improvements"],
	quickWins: [] as string[],
});

/** Résumé commun aux comparaisons (annonce / fiche ROME), au format de la carte de l’onglet IA. */
function matchToReview(match: CvMatchJob): CvReview {
	return {
		summary: match.summary,
		score: match.score ?? null,
		strengths: match.matched,
		// Les écarts n’ont pas de constat / extrait : la carte n’affiche que le résumé.
		improvements: match.gaps.map((g) => ({ ...g, finding: g.suggestion, evidence: "" })),
		quickWins: match.keywordsToAdd,
	};
}

/** Construit l’entrée de l’onglet IA depuis un résultat conservé (même chemin à la génération et au rechargement). */
export function aiResultToAdviceEntry(result: AiResultLike): AiAdviceEntry {
	const base = {
		id: result.id,
		title: result.title,
		createdAt: new Date(result.createdAt).getTime(),
	};

	switch (result.feature) {
		case "REVIEW_CV":
			return { ...base, kind: "review-cv", review: result.payload };
		case "COVER_LETTER": {
			const { letter, subject } = result.payload;
			return {
				...base,
				kind: "cover-letter",
				review: {
					summary: letter.slice(0, 400),
					...emptyLists(),
					quickWins: subject ? [subject] : [],
					score: null,
				},
				coverLetter: result.payload,
			};
		}
		case "MATCH_JOB":
			return {
				...base,
				kind: "match-job",
				review: matchToReview(result.payload),
				matchJob: result.payload,
			};
		case "MATCH_ROME_FICHE":
			return {
				...base,
				kind: "match-rome-fiche",
				review: matchToReview(result.payload),
				matchJob: result.payload,
				matchRomeFiche: true,
			};
		case "REWRITE_SECTION":
			return {
				...base,
				kind: "rewrite-section",
				review: {
					summary: result.payload.rewrite.rationale,
					...emptyLists(),
					score: null,
				},
				rewrite: result.payload.rewrite,
				rewriteSectionType: result.payload.sectionType,
				rewriteApplied: !!result.appliedAt,
			};
	}
}
