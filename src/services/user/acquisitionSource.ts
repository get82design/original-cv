/**
 * Première source d'acquisition d'un compte (UTM ou domaine du referrer).
 * Valeurs nettoyées côté serveur : le client est une source non fiable.
 */

export type AcquisitionInput = {
	source?: string | undefined;
	medium?: string | undefined;
	campaign?: string | undefined;
};

export type AcquisitionSource = {
	source: string;
	medium: string | null;
	campaign: string | null;
};

const MAX_LENGTH = 64;
/** Lettres, chiffres et quelques séparateurs usuels (utm_campaign, domaines) ; rien d'autre. */
const SAFE_VALUE = /^[a-z0-9][a-z0-9._\-/+ ]*$/;

function cleanValue(value: string | undefined): string | null {
	const normalized = value?.trim().toLowerCase().slice(0, MAX_LENGTH).trim();
	if (!normalized || !SAFE_VALUE.test(normalized)) return null;
	return normalized;
}

/** `null` si aucune source exploitable (la source est obligatoire, medium et campagne sont des détails). */
export function normalizeAcquisition(
	input: AcquisitionInput | undefined,
): AcquisitionSource | null {
	const source = cleanValue(input?.source);
	if (!source) return null;
	return {
		source,
		medium: cleanValue(input?.medium),
		campaign: cleanValue(input?.campaign),
	};
}

/** Un compte OAuth n'est rattaché qu'à sa première connexion : au-delà, on n'écrase rien. */
export const ACQUISITION_WINDOW_MS = 10 * 60 * 1000;
