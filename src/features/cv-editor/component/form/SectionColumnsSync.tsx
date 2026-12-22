import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { PAGE_LAYOUT_FIELD } from "@/features/cv-editor/utils/isModuleInSidebar";
import { getSectionColumnFixes } from "@/features/cv-editor/utils/sectionColumns";

/** Corrige dans le formulaire les réglages de colonnes devenus trop larges. */
export function SectionColumnsSync() {
	const { control, setValue } = useFormContext();
	const pageLayout = useWatch({ control, name: PAGE_LAYOUT_FIELD });
	const modules = useWatch({ control, name: "modules" });
	const skillGroups = useWatch({ control, name: "datas.skillGroup.content" });

	useEffect(() => {
		for (const fix of getSectionColumnFixes({ pageLayout, modules, skillGroups })) {
			setValue(fix.path, fix.value);
		}
	}, [pageLayout, modules, skillGroups, setValue]);

	return null;
}
