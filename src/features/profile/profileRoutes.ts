export const PROFILE_DASHBOARD_PATH = "/profile";
export const PROFILE_INFORMATIONS_PATH = "/profile/informations";

/** Lien du dashboard qui demande la récupération des données d'un CV dans le formulaire profil. */
export const recoverCvHref = (cvId: string) =>
	`${PROFILE_INFORMATIONS_PATH}?recoverCv=${encodeURIComponent(cvId)}`;

/** Id du CV à récupérer lu dans la query de l'URL (ignore tableau / valeur vide). */
export const parseRecoverCvId = (value: string | string[] | undefined): string | null =>
	typeof value === "string" && value.trim() !== "" ? value : null;
