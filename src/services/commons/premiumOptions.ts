/**
 * Options de mise en page réservées aux templates premium (gating).
 *
 * - Template gratuit : aucune option premium.
 * - Template premium, `capabilities` à null : toutes les options premium.
 * - Template premium, `capabilities` = liste : seulement celles de la liste.
 * - `capabilities` illisible (ni null ni tableau) : aucune (on refuse par défaut).
 *
 * Fonctions pures : le contrôle d'accès (qui a le droit) reste dans `templateAccessService`.
 */

export const PREMIUM_OPTION_KEYS = ["secondaryFont"] as const;

export type PremiumOptionKey = (typeof PREMIUM_OPTION_KEYS)[number];

export const PREMIUM_OPTION_LABELS: Record<PremiumOptionKey, string> = {
	secondaryFont: "Deuxième police",
};

/** Une option est « utilisée » quand le layoutGeneral du CV porte une valeur pour elle. */
const OPTION_DETECTORS: Record<PremiumOptionKey, (layoutGeneral: unknown) => boolean> = {
	secondaryFont: (layoutGeneral) => {
		const typography = (
			layoutGeneral as { layout?: { typography?: { secondaryFont?: unknown } } } | null | undefined
		)?.layout?.typography;
		return typography?.secondaryFont != null;
	},
};

/** Retire du layoutGeneral la valeur d'une option (sans muter l'objet reçu). */
const OPTION_STRIPPERS: Record<PremiumOptionKey, <T>(layoutGeneral: T) => T> = {
	secondaryFont: <T>(layoutGeneral: T): T => {
		const lg = layoutGeneral as {
			layout?: { typography?: Record<string, unknown> };
		};
		const typography = lg?.layout?.typography;
		if (!typography) return layoutGeneral;
		const { secondaryFont: _font, secondaryFontTargets: _targets, ...rest } = typography;
		return { ...lg, layout: { ...lg.layout, typography: rest } } as T;
	},
};

export type TemplateCapabilitiesFields = {
	isPremium: boolean;
	capabilities?: unknown;
};

export function isPremiumOptionKey(value: unknown): value is PremiumOptionKey {
	return typeof value === "string" && (PREMIUM_OPTION_KEYS as readonly string[]).includes(value);
}

/**
 * Lecture de `CVTemplate.capabilities` tel que stocké : `null` = toutes les options (premium),
 * tableau = restriction (clés inconnues ignorées), valeur illisible = aucune option.
 * Sans garde « premium » : voir `getTemplateCapabilities` pour l'accès effectif.
 */
export function parseStoredCapabilities(raw: unknown): PremiumOptionKey[] | null {
	if (raw === null || raw === undefined) return null;
	if (!Array.isArray(raw)) return [];
	return [...new Set(raw.filter(isPremiumOptionKey))];
}

export function getTemplateCapabilities(template: TemplateCapabilitiesFields): PremiumOptionKey[] {
	if (!template.isPremium) return [];
	return parseStoredCapabilities(template.capabilities) ?? [...PREMIUM_OPTION_KEYS];
}

/** Options premium utilisées par ce layoutGeneral. */
export function findUsedPremiumOptions(layoutGeneral: unknown): PremiumOptionKey[] {
	return PREMIUM_OPTION_KEYS.filter((key) => OPTION_DETECTORS[key](layoutGeneral));
}

/** Options utilisées mais non permises par les capabilities du template. */
export function findLockedOptions(
	layoutGeneral: unknown,
	allowed: readonly PremiumOptionKey[],
): PremiumOptionKey[] {
	return findUsedPremiumOptions(layoutGeneral).filter((key) => !allowed.includes(key));
}

/**
 * Côté éditeur (changement de template) : enlève les options que le template n'autorise pas.
 * Le serveur reste la source de vérité : il refuse ces options (voir `assertLayoutAllowed`).
 */
export function stripLockedOptions<T>(layoutGeneral: T, allowed: readonly PremiumOptionKey[]): T {
	return findLockedOptions(layoutGeneral, allowed).reduce(
		(current, key) => OPTION_STRIPPERS[key](current),
		layoutGeneral,
	);
}

export function lockedOptionsMessage(locked: readonly PremiumOptionKey[]): string {
	const labels = locked.map((key) => PREMIUM_OPTION_LABELS[key]).join(", ");
	return `Option réservée aux modèles premium : ${labels}`;
}
