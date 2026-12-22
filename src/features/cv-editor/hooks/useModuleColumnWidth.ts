import { useFormContext } from "react-hook-form";
import { PAGE_LAYOUT_FIELD } from "@/features/cv-editor/utils/isModuleInSidebar";
import { columnWidthOf } from "@/features/cv-editor/utils/utilsCv/cols";

/** Largeur de la colonne qui porte le module `type`. */
export function useModuleColumnWidth(type: string) {
	const { watch } = useFormContext();
	const modules = watch("modules") as { type: string; column?: number }[] | undefined;
	const column = modules?.find((m) => m.type === type)?.column;
	return columnWidthOf(watch(PAGE_LAYOUT_FIELD), column);
}
