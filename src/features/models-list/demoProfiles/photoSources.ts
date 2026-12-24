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
 * Portraits générés avec Gemini (Google), reçus le 2026-12-23 ; ils remplacent ceux du 2026-10-25.
 * Justificatifs : deux PDF des conditions de Google (voir `proof`).
 */
const GEMINI = {
	origin: "ia",
	tool: "Gemini (Google), modèle d’image non précisé",
	obtainedAt: "2026-12-23",
	licence:
		"Conditions d’utilisation de Google, version « à compter du 30 juillet 2026 » (consultées le 2026-12-22)",
	proof:
		"Documents/OriginalCV-preuves/google-ia-generative/conditions-google-2026-12-23.pdf (PDF officiel de Google créé le 2026-07-16, fourni le 2026-12-23 ; SHA-256 : d7edf5669e61d3a3c59a3afa6d5c8fc62e1103aa07285082bc3aca49110d7755) + Documents/OriginalCV-preuves/google-ia-generative/conditions-google-page-2026-12-23.pdf (page https://policies.google.com/terms?hl=fr&gl=FR imprimée par Claude depuis le cloud, sans connexion au compte Google, le 2026-12-23 à 13:23 UTC ; SHA-256 : 0d9ba0b782152274137bc8cc6d2d49762a25feaf60c41e2a5e2044fabac7ed85)",
	notes:
		"Images générées avec un compte Google personnel (confirmé le 2026-12-23). Les conditions indiquent que Google ne revendique pas la propriété des contenus originaux générés ; cela ne garantit ni droit d’auteur ni exclusivité, à faire confirmer par un juriste avant la prod. Interdit : faire croire qu’un contenu d’IA générative a été créé par un humain, ou s’en servir pour entraîner un modèle. Les fichiers d’origine (1024×1024) contiennent la signature C2PA de Google (« Created by Google Generative AI ») : les conserver, car elle est perdue dans les versions 512×512.",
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
