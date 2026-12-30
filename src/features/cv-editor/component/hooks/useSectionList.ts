import { useCallback, useEffect, useRef } from "react";
import { useFormContext } from "react-hook-form";
import { moduleField } from "@/features/cv-editor/utils/fields/moduleField";
import type { ListItem } from "@utils/type";
import { useCreateCvContext } from "../context/CreateCvContext";

type UseSectionListArgs<TItem, TSettings> = {
	contentField: string; // FieldNameX.content
	moduleType: string; // 'language' | 'socialMedia' | 'skill' ...
	createInit: (opts: { order: number; settings?: TSettings }) => ListItem<TItem>;
};
export function useSectionList<TItem, TSettings>({
	contentField,
	moduleType,
	createInit,
}: UseSectionListArgs<TItem, TSettings>) {
	const { watch, setValue } = useFormContext();
	const { sectionSelected, itemSelection, setItemSelection } = useCreateCvContext();
	const hasSeededRef = useRef(false);
	const itemSelected = itemSelection.moduleType === moduleType ? itemSelection.key : "";
	const setItemSelected = useCallback(
		(key: string) =>
			setItemSelection((prev) =>
				// Vider ne concerne que sa propre section ; sans changement, pas de nouveau rendu
				(key === "" && prev.moduleType !== moduleType) ||
				(prev.moduleType === moduleType && prev.key === key)
					? prev
					: { moduleType, key },
			),
		[moduleType, setItemSelection],
	);
	const items: ListItem<TItem>[] = watch(contentField) || [];
	const pathSettingsContent = moduleField(watch("modules"), moduleType, "settings", "content");

	const settingsContent: TSettings | undefined = pathSettingsContent
		? watch(pathSettingsContent)
		: undefined;

	const createNewItem = () =>
		createInit({
			order: items.length + 1,
			...(settingsContent !== undefined ? { settings: settingsContent } : {}),
		});

	useEffect(() => {
		if (!hasSeededRef.current && items.length === 0 && settingsContent) {
			hasSeededRef.current = true;
			setValue(contentField, [createInit({ order: 1, settings: settingsContent })]);
		}
		if (items.length > 0) hasSeededRef.current = true;
	}, [items, setValue, settingsContent, contentField, createInit]);

	// Clic hors section / autre section → reset la sélection d’item
	// (sinon le champ « ajouter une mission » reste affiché)
	useEffect(() => {
		if (sectionSelected !== `section-${moduleType}`) {
			setItemSelected("");
		}
	}, [sectionSelected, moduleType, setItemSelected]);

	return {
		items,
		settingsContent,
		itemSelected, // ex-sexionSelected
		setItemSelected,
		createNewItem,
	};
}
