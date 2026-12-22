import { isModuleInSidebar } from "@/features/cv-editor/utils/isModuleInSidebar";

export const COL_CLASS = {
	1: "grid-cols-1",
	2: "grid-cols-2",
	3: "grid-cols-3",
	4: "grid-cols-4",
} as const;

/**
 * Largeur de la colonne de page qui porte une section (mesurée en marge « sm ») :
 * full = 1 colonne, main = colonne large à côté d'une sidebar (5/8),
 * half = 2 colonnes égales (4/8), narrow = sidebar (3/8).
 */
export type CvColumnWidth = "full" | "main" | "half" | "narrow";

export function columnWidthOf(
	pageLayout: string | null | undefined,
	column?: number,
): CvColumnWidth {
	if (pageLayout === "TwoColumnCenter") return "half";
	if (pageLayout !== "TwoColumnSideBar") return "full";
	return isModuleInSidebar(pageLayout, column) ? "narrow" : "main";
}

export type GroupColumns = 1 | 2 | 3;
export type ItemColumns = 1 | 2 | 3;

/**
 * Skills : colonnes de groupes → colonnes de skills autorisées par largeur.
 * Un skill (nom + niveau) occupe environ 200 px : au-delà, il déborde sur son voisin.
 */
export const SKILL_OPTIONS: Record<
	CvColumnWidth,
	Partial<Record<GroupColumns, readonly ItemColumns[]>>
> = {
	full: { 1: [1, 2, 3], 2: [1], 3: [1] },
	main: { 1: [1, 2], 2: [1] },
	half: { 1: [1] },
	narrow: { 1: [1] },
};

/** Tags : nombre de colonnes de groupes autorisé. */
export const TAG_GROUP_OPTIONS: Record<CvColumnWidth, readonly (1 | 2)[]> = {
	full: [1, 2],
	main: [1, 2],
	half: [1],
	narrow: [1],
};

/** Compétences : grille des groupes, sans réglage utilisateur. */
export function competenceGroupColumns(width: CvColumnWidth): 1 | 2 {
	return width === "full" || width === "main" ? 2 : 1;
}

/** Valeur autorisée la plus proche sans dépasser la demande. */
function clampToOptions<T extends number>(options: readonly T[], value: unknown): T {
	const wanted = Number(value);
	const limit = Number.isFinite(wanted) ? wanted : 2;
	return options.filter((n) => n <= limit).at(-1) ?? (options[0] as T);
}

export function skillGroupOptions(width: CvColumnWidth): GroupColumns[] {
	return Object.keys(SKILL_OPTIONS[width]).map(Number) as GroupColumns[];
}

export function clampSkillGroupColumns(width: CvColumnWidth, value: unknown): GroupColumns {
	return clampToOptions(skillGroupOptions(width), value ?? 1);
}

export function skillItemOptions(width: CvColumnWidth, groupCols: unknown): readonly ItemColumns[] {
	return SKILL_OPTIONS[width][clampSkillGroupColumns(width, groupCols)] ?? [1];
}

export function clampItemColumns(
	width: CvColumnWidth,
	groupCols: unknown,
	itemCols: unknown,
): ItemColumns {
	return clampToOptions(skillItemOptions(width, groupCols), itemCols);
}

export function clampTagGroupColumns(width: CvColumnWidth, value: unknown): 1 | 2 {
	return clampToOptions(TAG_GROUP_OPTIONS[width], value ?? 1);
}
