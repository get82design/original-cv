/** Champs vides ignorés : un input monté pose `""` ou `undefined` sans que l’utilisateur ait rien saisi. */
function serialize(value: unknown): string {
	return (
		JSON.stringify(value, (_key, v) => (v === null || v === "" ? undefined : (v as unknown))) ?? ""
	);
}

export type CvChangeTracker = {
	/** CV chargé ou enregistré : plus rien à perdre. */
	markClean: () => void;
	/** À appeler avant chaque interaction : fige l’état de départ s’il ne l’est pas déjà. */
	snapshot: () => void;
	hasChanges: () => boolean;
};

/**
 * Détecte les modifications non enregistrées en comparant le contenu réel du formulaire.
 * `formState.isDirty` ne convient pas : undo, IA et import passent par `reset()`, qui le remet à zéro.
 * L’état de départ est pris à la première interaction, une fois les réglages automatiques posés.
 */
export function createCvChangeTracker(read: () => unknown): CvChangeTracker {
	let baseline: string | null = null;
	return {
		markClean: () => {
			baseline = null;
		},
		snapshot: () => {
			baseline ??= serialize(read());
		},
		hasChanges: () => baseline !== null && serialize(read()) !== baseline,
	};
}
