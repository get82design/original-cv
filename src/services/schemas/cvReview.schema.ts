import { z } from "zod";

/**
 * Sortie structurée d’une relecture générale IA du CV.
 * Objectif V0 : tester la pertinence des réponses (pas encore d’apply auto).
 */
export const cvReviewPrioritySchema = z.enum(["haute", "moyenne", "basse"]);

/** Valeur de `evidence` quand l’élément manque dans tout le CV. */
export const CV_REVIEW_EVIDENCE_ABSENT =
	"absent après vérification de toutes les sections";

export const cvReviewImprovementSchema = z.object({
	/** Section concernée : expériences, description, compétences… */
	area: z.string().trim().min(1),
	priority: cvReviewPrioritySchema.nullish(),
	/** Constat factuel (ce qui pose problème, ou ce qui manque et où on l’a cherché) */
	finding: z.string().trim().min(1),
	/**
	 * Preuve : extrait EXACT du CV qui justifie le constat,
	 * ou CV_REVIEW_EVIDENCE_ABSENT si l’élément manque partout.
	 */
	evidence: z.string().trim().min(1),
	suggestion: z.string().trim().min(1),
});

/** Minuscules, sans accents ni ponctuation : ne compare que les suites de mots. */
function normalizeForMatch(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();
}

export function isEvidenceAbsent(evidence: string): boolean {
	return (
		normalizeForMatch(evidence) === normalizeForMatch(CV_REVIEW_EVIDENCE_ABSENT)
	);
}

/**
 * Vrai si l’extrait cité existe dans le CV (tolérant à la casse, aux accents,
 * à la ponctuation et aux séparateurs). « … » / « ... » permettent de sauter du texte :
 * chaque fragment doit alors apparaître (mots entiers) dans le CV.
 */
export function isEvidenceInCv(evidence: string, cvText: string): boolean {
	const haystack = ` ${normalizeForMatch(cvText)} `;
	const fragments = evidence
		.split(/…|\.{3}/)
		.map(normalizeForMatch)
		.filter(Boolean);
	if (fragments.join(" ").length < 4) return false;
	return fragments.every((fragment) => haystack.includes(` ${fragment} `));
}

/** Pistes dont la preuve n’est ni l’aveu d’absence ni un extrait réel du CV. */
export function findUnverifiedImprovements(
	review: { improvements: CvReviewImprovement[] },
	cvText: string,
): CvReviewImprovement[] {
	return review.improvements.filter(
		(item) =>
			!isEvidenceAbsent(item.evidence) &&
			!isEvidenceInCv(item.evidence, cvText),
	);
}

/** Critères notés (chacun /10). */
export const CV_REVIEW_CRITERIA = [
	"identity",
	"content",
	"skills",
	"impact",
	"writing",
] as const;
export type CvReviewCriterion = (typeof CV_REVIEW_CRITERIA)[number];

export const CV_REVIEW_CRITERIA_LABELS: Record<CvReviewCriterion, string> = {
	identity: "Identité",
	content: "Contenu",
	skills: "Compétences",
	impact: "Impact",
	writing: "Rédaction",
};

export const cvReviewCriterionSchema = z.object({
	/** Note /10 du critère — null si trop peu d’infos pour juger */
	score: z.number().min(0).max(10).nullish(),
	/** Justification courte (1–2 phrases) */
	comment: z.string().trim().min(1).nullish(),
});

export const cvReviewScoresSchema = z.object({
	/** Titre, coordonnées, accroche, lisibilité de l’identité professionnelle */
	identity: cvReviewCriterionSchema.nullish(),
	/** Pertinence, complétude et cohérence du parcours (expériences, formations…) */
	content: cvReviewCriterionSchema.nullish(),
	/** Pertinence, clarté et mise en avant des compétences / mots-clés */
	skills: cvReviewCriterionSchema.nullish(),
	/** Résultats concrets, chiffres, réalisations plutôt que simples tâches */
	impact: cvReviewCriterionSchema.nullish(),
	/** Clarté, concision, style, orthographe, verbes d’action */
	writing: cvReviewCriterionSchema.nullish(),
});

export type CvReviewScores = z.infer<typeof cvReviewScoresSchema>;

/**
 * Moyenne des 5 notes (arrondie à 0,1), ou null si aucune note exploitable.
 * Les critères non notés (null) sont ignorés.
 */
export function computeCvReviewAverage(
	scores: CvReviewScores | null | undefined,
): number | null {
	if (!scores) return null;
	const values = CV_REVIEW_CRITERIA.map((key) => scores[key]?.score).filter(
		(v): v is number => typeof v === "number",
	);
	if (values.length === 0) return null;
	const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
	return Math.round(avg * 10) / 10;
}

export const cvReviewSchema = z
	.object({
		/** Synthèse en 2–4 phrases */
		summary: z.string().trim().min(1),
		/**
		 * Note globale /10 : recalculée côté serveur comme moyenne de `scores`
		 * quand au moins un critère est noté ; sinon valeur de l’IA (ou null).
		 */
		score: z.number().min(0).max(10).nullish(),
		/** Notes détaillées : identité, contenu, compétences, impact, rédaction */
		scores: cvReviewScoresSchema.nullish(),
		strengths: z.array(z.string().trim().min(1)).default([]),
		improvements: z.array(cvReviewImprovementSchema).default([]),
		/** Petites actions concrètes et rapides */
		quickWins: z.array(z.string().trim().min(1)).default([]),
	})
	.transform((review) => ({
		...review,
		score: computeCvReviewAverage(review.scores) ?? review.score,
	}));

export type CvReview = z.infer<typeof cvReviewSchema>;
export type CvReviewImprovement = z.infer<typeof cvReviewImprovementSchema>;

/** JSON Schema dérivé de Zod (contrat pour le prompt). */
export const cvReviewJsonSchema = z.toJSONSchema(cvReviewSchema, {
	unrepresentable: "any",
	io: "input",
});

const PROMPT_RULES = `Règles :
- Tu es un coach CV francophone, direct et bienveillant.
- Base-toi UNIQUEMENT sur le contenu fourni (n'invente pas d’expériences).
- Sois concret : chaque suggestion doit être actionnable.
- N'invente aucun chiffre, même à titre d'exemple. Indique le type d'indicateur à chercher (ex. : « taux de conversion », « nombre de clients par jour »), jamais une valeur.
- Avant de proposer d'ajouter ou de préciser un élément, vérifie qu'il n'est présent dans AUCUNE section du CV. S'il est déjà présent ailleurs, ne propose pas de l'ajouter : propose au besoin de le mettre en valeur ou de le déplacer.
- strengths : 2 à 5 points max.
- improvements : 3 à 8 items, priorisés si possible. Chaque piste DOIT contenir :
  - area : la section concernée ;
  - finding : le constat factuel (ce qui pose problème, ou ce qui manque ET où tu l’as cherché) ;
  - evidence : soit un extrait EXACT du CV, recopié mot pour mot (une seule ligne, 200 caractères max, « … » autorisé pour sauter du texte), soit exactement la mention « ${CV_REVIEW_EVIDENCE_ABSENT} » ;
  - suggestion : l’action à faire.
- Règles de preuve : n’invente, ne reformule et ne traduis jamais un extrait (il est vérifié automatiquement, une piste dont l’extrait est introuvable est supprimée). Si la piste porte sur quelque chose de présent mais faible, cite-le. N’utilise « ${CV_REVIEW_EVIDENCE_ABSENT} » que si tu as parcouru TOUTES les sections et que l’élément n’apparaît nulle part. Pas de preuve possible = pas de piste.
- quickWins : 2 à 5 actions faciles (formulation, ordre, mots-clés…).
- Chaque quickWin doit découler d'une piste de improvements ou d'un commentaire de scores.
- scores : note chacun des 5 critères de 0 à 10 (décimale autorisée), avec un comment de 1–2 phrases qui justifie la note et cite un élément précis du CV :
  - identity : titre/poste visé, coordonnées, accroche/résumé, cohérence de l’image professionnelle.
  - content : pertinence, complétude et cohérence du parcours (expériences, formations, chronologie, trous inexpliqués).
  - skills : pertinence, clarté et structuration des compétences, présence de mots-clés du métier visé.
  - impact : résultats concrets, chiffres, réalisations plutôt que simples listes de tâches.
  - writing (rédaction) : clarté, concision, style, verbes d’action, orthographe et grammaire, homogénéité.
- Barème : 0–3 insuffisant, 4–5 faible, 6–7 correct, 8–9 très bon, 10 exemplaire. Sois exigeant et honnête : ne gonfle pas les notes, un CV moyen doit obtenir autour de 5–6.
- Si un critère est impossible à juger faute d’informations, mets sa note à null (et non 0).
- score : moyenne arithmétique des notes de scores (sera recalculée côté serveur) ; null si aucun critère n’est noté.
- Les strengths et improvements doivent être cohérents avec les notes : un critère noté < 7 doit apparaître dans improvements.
- Niveaux (languages / skills / expertise) : ce sont des notes UI sans texte affiché. Les sections Compétences, Langues et Expertise font partie du CV et doivent être analysées comme les autres (noms d'outils, savoir-faire, langues). Seul l'indicateur de niveau associé à chaque élément (jauge, étoiles, pourcentage) est à ignorer : ne le commente pas.
- Réponds UNIQUEMENT avec un JSON valide (pas de markdown, pas de commentaire).`;

/**
 * Prompt système pour la relecture — schema JSON dérivé de Zod.
 * @param cvText contenu textuel aplati du CV (header + sections).
 */
export function buildCvReviewSystemPrompt(options: {
	cvText: string;
	validationErrors?: string;
}): string {
	const schemaBlock = JSON.stringify(cvReviewJsonSchema, null, 2);
	const correction = options.validationErrors
		? `\n\nLa réponse précédente était invalide. Corrige uniquement selon ces erreurs :\n${options.validationErrors}\nRenvoie le JSON complet corrigé.`
		: "";

	return `Tu analyses un CV et produis une relecture structurée.
Réponds avec un unique objet JSON conforme à ce JSON Schema :

${schemaBlock}

${PROMPT_RULES}

--- Contenu du CV ---
${options.cvText}
--- Fin du CV ---${correction}`;
}
