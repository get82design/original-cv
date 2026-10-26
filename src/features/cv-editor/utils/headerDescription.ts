/**
 * Description « dans le header » (`layout.descriptionInHeader`) : le texte est saisi dans le header,
 * fixe, hors du glisser-déposer. La section « Description » ne doit alors ni s'afficher dans les
 * colonnes, ni être proposée dans le menu d'ajout de sections. Les données restent celles de la
 * description (`datas.description`) : changer de template ne les perd pas.
 */

export const DESCRIPTION_MODULE_TYPE = "description";

type ModuleLike = { type: string; isActive: boolean };

/** Modules à afficher dans les colonnes : sans la description quand elle est dans le header. */
export function modulesForColumns<T extends { type: string }>(
	modules: readonly T[],
	descriptionInHeader: boolean | null | undefined,
): T[] {
	return modules.filter((m) => !(descriptionInHeader && m.type === DESCRIPTION_MODULE_TYPE));
}

/** Modules inactifs proposés à l'ajout : sans la description quand elle est dans le header. */
export function modulesForAddMenu<T extends ModuleLike>(
	modules: readonly T[],
	descriptionInHeader: boolean | null | undefined,
): T[] {
	return modulesForColumns(modules, descriptionInHeader).filter((m) => m.isActive === false);
}
