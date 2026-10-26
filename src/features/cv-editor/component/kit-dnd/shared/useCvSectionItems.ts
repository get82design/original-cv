import { useMemo } from "react";
import { useFormContext } from "react-hook-form";
import { buildItemUse } from "./SectionCatalog";

export function useCvSectionItems(column?: number) {
	const { watch } = useFormContext();
	const watchModules = watch("modules");
	const watchTemplateConfig = watch("layoutGeneral.defaultStyles");
	// Description saisie dans le header : pas de section « Description » dans les colonnes
	const descriptionInHeader = watch("layoutGeneral.layout.descriptionInHeader") as
		| boolean
		| undefined;
	return useMemo(
		() => buildItemUse(watchModules ?? [], watchTemplateConfig, column, { descriptionInHeader }),
		[watchModules, watchTemplateConfig, column, descriptionInHeader],
	);
}
