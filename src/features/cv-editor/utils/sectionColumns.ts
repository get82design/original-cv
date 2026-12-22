import type { CvModulesInput } from "@/services/schemas/cvSave.schema";
import {
	clampItemColumns,
	clampSkillGroupColumns,
	clampTagGroupColumns,
	columnWidthOf,
} from "./utilsCv/cols";

export type ColumnFix = { path: string; value: number };

type SkillGroupColumns = { content?: { settings?: { itemColumns?: unknown } | null } | null };

/**
 * Valeurs de colonnes enregistrées qui débordent dans la colonne actuelle de la section
 * (déplacement, changement de template, ancien CV), avec leur valeur corrigée.
 */
export function getSectionColumnFixes({
	pageLayout,
	modules,
	skillGroups,
}: {
	pageLayout: string | null | undefined;
	modules: CvModulesInput[] | null | undefined;
	skillGroups: SkillGroupColumns[] | null | undefined;
}): ColumnFix[] {
	const fixes: ColumnFix[] = [];

	modules?.forEach((mod, index) => {
		if (mod.type !== "skill" && mod.type !== "tag") return;

		const width = columnWidthOf(pageLayout, mod.column);
		const content = (mod.settings as { content?: { groupColumns?: unknown } } | undefined)?.content;
		const groupCols = content?.groupColumns;

		if (groupCols != null) {
			const clamp = mod.type === "skill" ? clampSkillGroupColumns : clampTagGroupColumns;
			const next = clamp(width, groupCols);
			if (Number(groupCols) !== next) {
				fixes.push({ path: `modules.${index}.settings.content.groupColumns`, value: next });
			}
		}

		if (mod.type !== "skill") return;

		skillGroups?.forEach((group, groupIndex) => {
			const itemCols = group?.content?.settings?.itemColumns;
			if (itemCols == null) return;
			const next = clampItemColumns(width, groupCols, itemCols);
			if (Number(itemCols) !== next) {
				fixes.push({
					path: `datas.skillGroup.content.${groupIndex}.content.settings.itemColumns`,
					value: next,
				});
			}
		});
	});

	return fixes;
}
