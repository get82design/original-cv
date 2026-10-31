import { arrayMove } from "@dnd-kit/sortable";
import type { CvModulesInput } from "@/services/schemas/cvSave.schema";

/** Types de sections autorisés dans une colonne étroite (sidebar). */
export const SIDEBAR_ALLOWED = new Set([
	"language",
	"tag",
	"socialMedia",
	"passion",
	"prize",
	"expertise",
	"stat",
]);

/** "section-education" → "education" */
export function sectionIdToType(id: string | number) {
	return String(id).replace(/^section-/, "");
}

/** Une section peut-elle aller dans cette colonne ? (sidebar = types restreints) */
export function canMoveSectionToColumn(
	type: string,
	targetColumn: number,
	sidebarColumns: number[],
): boolean {
	return !(sidebarColumns.includes(targetColumn) && !SIDEBAR_ALLOWED.has(type));
}

/** En sidebar, les contenus passent sur 1 colonne. */
export function forceSidebarInnerColumns(
	modules: CvModulesInput[],
	movedType: string,
): CvModulesInput[] {
	return modules.map((mod) => {
		if (mod.type !== movedType) return mod;
		if (mod.type === "skill" || mod.type === "tag") {
			const settings = (mod.settings ?? {}) as Record<string, unknown>;
			const content = (settings.content ?? {}) as Record<string, unknown>;
			return {
				...mod,
				settings: {
					...settings,
					content: { ...content, groupColumns: 1 },
				},
			};
		}
		if (!SIDEBAR_ALLOWED.has(mod.type)) return mod;
		const settings = (mod.settings ?? {}) as Record<string, unknown>;
		const content = (settings.content ?? {}) as Record<string, unknown>;
		return {
			...mod,
			settings: {
				...settings,
				content: { ...content, columns: 1 },
			},
		};
	});
}

/** Réécrit order (+ column) pour une liste de types dans une colonne. */
export function applyOrdersForColumn(
	modules: CvModulesInput[],
	column: number,
	orderedTypes: string[],
): CvModulesInput[] {
	const orderByType = Object.fromEntries(orderedTypes.map((type, index) => [type, index + 1]));
	return modules.map((mod) => {
		const nextOrder = orderByType[mod.type];
		if (nextOrder == null) return mod;
		return { ...mod, column, order: nextOrder };
	});
}

/**
 * Monte (-1) ou descend (+1) une section dans sa colonne.
 * `columnsTypes[c]` = types visibles de la colonne c, dans l'ordre d'affichage.
 * Retourne null si le déplacement est impossible (déjà en bout de colonne, section inconnue).
 */
export function moveSectionWithinColumn(
	modules: CvModulesInput[],
	columnsTypes: string[][],
	type: string,
	direction: -1 | 1,
): CvModulesInput[] | null {
	const column = columnsTypes.findIndex((types) => types.includes(type));
	if (column < 0) return null;
	const types = columnsTypes[column] ?? [];
	const from = types.indexOf(type);
	const to = from + direction;
	if (to < 0 || to >= types.length) return null;
	return applyOrdersForColumn(modules, column, arrayMove(types, from, to));
}

/**
 * Passe une section dans une autre colonne (en fin de colonne), selon les mêmes règles que le
 * glisser-déposer : types restreints en sidebar, contenus remis sur 1 colonne.
 * Retourne null si le déplacement est impossible ou interdit.
 */
export function moveSectionToColumn(
	modules: CvModulesInput[],
	columnsTypes: string[][],
	type: string,
	targetColumn: number,
	sidebarColumns: number[],
): CvModulesInput[] | null {
	const sourceColumn = columnsTypes.findIndex((types) => types.includes(type));
	if (sourceColumn < 0 || sourceColumn === targetColumn) return null;
	if (targetColumn < 0 || targetColumn >= columnsTypes.length) return null;
	if (!canMoveSectionToColumn(type, targetColumn, sidebarColumns)) return null;

	const sourceTypes = (columnsTypes[sourceColumn] ?? []).filter((t) => t !== type);
	const targetTypes = [...(columnsTypes[targetColumn] ?? []), type];

	let next = applyOrdersForColumn(modules, sourceColumn, sourceTypes);
	next = applyOrdersForColumn(next, targetColumn, targetTypes);
	if (sidebarColumns.includes(targetColumn)) {
		next = forceSidebarInnerColumns(next, type);
	}
	return next;
}

/**
 * Monte (-1) ou descend (+1) un élément dans sa liste (clientKey) et renumérote `order`.
 * Retourne null si le déplacement est impossible.
 */
export function moveItemInList<T extends { clientKey: string; order?: number }>(
	list: T[],
	clientKey: string,
	direction: -1 | 1,
): T[] | null {
	const from = list.findIndex((item) => item.clientKey === clientKey);
	if (from < 0) return null;
	const to = from + direction;
	if (to < 0 || to >= list.length) return null;
	return arrayMove(list, from, to).map((item, index) => ({ ...item, order: index + 1 }));
}
