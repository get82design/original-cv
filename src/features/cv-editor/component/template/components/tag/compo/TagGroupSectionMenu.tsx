import { Menu } from "primereact/menu";
import { useRef } from "react";
import { useFormContext } from "react-hook-form";
import { RadioRhf } from "@/components/input/radio/RadioRhf";
import { ToolbarOptionsButton } from "@/features/cv-editor/component/template/components/common-compo/section/ToolbarOptionsButton";
import { useModuleColumnWidth } from "@/features/cv-editor/hooks/useModuleColumnWidth";
import { moduleField } from "@/features/cv-editor/utils/fields/moduleField";
import { TAG_GROUP_OPTIONS } from "@/features/cv-editor/utils/utilsCv/cols";

/** Options de la section tag : groupes de tags sur 1 ou 2 colonnes (hors sidebar). */
export const TagGroupSectionMenu = () => {
	const menuRef = useRef<Menu>(null);
	const { watch } = useFormContext();
	const modules = watch("modules");
	const pathDesign = moduleField(modules, "tag", "settings", "content");

	const width = useModuleColumnWidth("tag");
	const groupOptions = TAG_GROUP_OPTIONS[width];

	// → modules.{i}.settings.content
	const columnsPath = `${pathDesign}.groupColumns`;
	const watchColumns = Number(watch(columnsPath) ?? 1);
	const items = [
		{
			label: "Options",
			items: [
				{
					template: (
						<div className="flex flex-col py-1 px-4 gap-2">
							<p>Groupes sur colonnes</p>
							<div className="grid grid-cols-2 gap-6">
								<RadioRhf name={columnsPath} label="1" value={1} checked={watchColumns === 1} />
								<RadioRhf
									name={columnsPath}
									label="2"
									value={2}
									checked={watchColumns === 2}
									disabled={!groupOptions.includes(2)}
								/>
							</div>
							{!groupOptions.includes(2) && (
								<small className="text-muted-color">
									Choix grisé : trop large pour cette mise en page.
								</small>
							)}
						</div>
					),
				},
			],
		},
	];

	if (width === "narrow") return null;

	return (
		<>
			<ToolbarOptionsButton menuRef={menuRef} />
			<Menu model={items} popup ref={menuRef} style={{ width: 300 }} />
		</>
	);
};
