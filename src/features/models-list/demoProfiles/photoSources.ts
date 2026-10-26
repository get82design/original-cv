import type { DemoProfile } from "./types";

/**
 * Registre de provenance des portraits des profils exemples (`public/assets/demo-profiles/`).
 * Une entrée par profil, obligatoire (un test le vérifie) : on doit pouvoir prouver, pour
 * chaque visage affiché sur le site, d’où il vient et sous quelle licence il est utilisé.
 *
 * - `ia` : image générée par un outil d’IA. Garder la capture des CGU de l’outil (usage
 *   commercial autorisé) et vérifier qu’aucun visage ne ressemble à une personne réelle.
 * - `stock` : banque d’images. Il faut un **model release** et une licence qui autorise
 *   l’usage dans un produit / un template (souvent une licence étendue).
 * - `shooting` : photo prise pour le projet. Contrat écrit avec le modèle (cession du droit
 *   à l’image : durée, territoire, supports, usage commercial) et cession du photographe.
 * - `a-renseigner` : provenance pas encore documentée (bloque l’ouverture prod, cf. TODO).
 */
export type DemoPhotoOrigin = "ia" | "stock" | "shooting" | "a-renseigner";

export type DemoPhotoSource = {
	profileId: DemoProfile["id"];
	origin: DemoPhotoOrigin;
	/** Outil d’IA (nom + version) ou banque d’images / photographe. */
	tool?: string;
	/** Date d’obtention de l’image, `AAAA-MM-JJ`. */
	obtainedAt?: string;
	/** Licence ou CGU applicables (nom, version ou date de consultation). */
	licence?: string;
	/** Justificatif conservé : chemin dans un dossier privé, ou URL (CGU, release, contrat). */
	proof?: string;
	notes?: string;
};

/**
 * Portraits générés avec l’application Gemini (Google), le 2026-10-25 (date indiquée par l’outil).
 * Justificatif : PDF datés des conditions de Google, capturés le 2026-10-26 (voir `proof`).
 */
const GEMINI = {
	origin: "ia",
	tool: "Gemini (Google), modèle d’image non précisé",
	obtainedAt: "2026-10-25",
	licence:
		"Conditions d’utilisation de Google, version « à compter du 30 juillet 2026 » (consultées le 2026-10-26)",
	proof:
		"Documents/OriginalCV-preuves/google-ia-generative/ (PDF + LISEZMOI.txt avec empreintes SHA-256)",
	notes:
		"Les conditions supplémentaires de l’IA générative (9 août 2023) ne s’appliquent plus depuis le 22 mai 2024 ; le Règlement sur les utilisations interdites de l’IA générative (17 décembre 2024) reste cité. Interdit : faire croire qu’un contenu d’IA générative a été créé par un humain, ou s’en servir pour entraîner un modèle. Aucune clause explicite trouvée sur la propriété / l’usage commercial des images générées : à faire confirmer avant la prod. Compte Google professionnel payé par l’entreprise (Workspace probable) : les conditions applicables peuvent être celles de l’accord Workspace de l’entreprise, pas les conditions grand public capturées ici. À confirmer (droits sur les sorties, usage pour un projet personnel) ou à régénérer avec un compte personnel.",
} as const;

export const DEMO_PHOTO_SOURCES: readonly DemoPhotoSource[] = [
	{ profileId: "clara-delorme", ...GEMINI },
	{ profileId: "thomas-mercier", ...GEMINI },
	{ profileId: "sarah-benali", ...GEMINI },
	{ profileId: "ines-marchand", ...GEMINI },
	{ profileId: "lucas-fontaine", ...GEMINI },
];

/** Champs à fournir pour clore le registre (contrôlés par `npm run demo-photos:check`). */
export const REQUIRED_PHOTO_PROOF_FIELDS = ["tool", "obtainedAt", "licence", "proof"] as const;

/** Entrées dont la provenance n’est pas encore documentée ou dont il manque un justificatif. */
export function photoSourcesToComplete(
	sources: readonly DemoPhotoSource[] = DEMO_PHOTO_SOURCES,
): DemoPhotoSource[] {
	return sources.filter(
		(s) =>
			s.origin === "a-renseigner" || REQUIRED_PHOTO_PROOF_FIELDS.some((field) => !s[field]?.trim()),
	);
}
