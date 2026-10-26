import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";

export const PAGE_LAYOUT_FIELD = FieldNameLayoutGeneral.pageLayout;

/**
 * Un module est "en sidebar" seulement si la page a une sidebar (TwoColumnSideBar) et qu'il est en colonne 0.
 * En 1 colonne (OneColumnModel), tous les modules sont en `column: 0` mais il n'y a pas de sidebar.
 */
export function isModuleInSidebar(pageLayout: string | null | undefined, column?: number): boolean {
	return pageLayout === "TwoColumnSideBar" && (column ?? 0) === 0;
}
