import { moduleField } from "@/features/cv-editor/utils/fields/moduleField";
import { Menu } from "primereact/menu";
import { isModuleInSidebar, PAGE_LAYOUT_FIELD } from "@/features/cv-editor/utils/isModuleInSidebar";
import { useFormContext } from "react-hook-form";
import { useRef } from "react";
import { RadioRhf } from "@/components/input/radio/RadioRhf";
import { ToolbarOptionsButton } from "@/features/cv-editor/component/template/components/common-compo/section/ToolbarOptionsButton";

export const StatSectionMenu = () => {
	const menuRef = useRef<Menu>(null);
	const { watch } = useFormContext();
	const modules = watch("modules");
	const pathDesign = moduleField(modules, "stat", "settings", "content");

	const statMod = modules?.find((m: { type: string }) => m.type === "stat");
	const inSidebar = isModuleInSidebar(watch(PAGE_LAYOUT_FIELD), statMod?.column);

	const columnsPath = `${pathDesign}.columns`;
	const watchColumns = watch(columnsPath);
	const items = [
		{
			label: "Options",
			items: [
				{
					template: (
						<div className="flex flex-col py-1 px-4 gap-2">
							<p>Nombre de colonnes</p>
							<div className="grid grid-cols-2 gap-6">
								<RadioRhf
									name={columnsPath}
									label="2"
									value="2"
									checked={watchColumns === 2 || watchColumns === "2"}
								/>
								<RadioRhf
									name={columnsPath}
									label="3"
									value="3"
									checked={watchColumns === 3 || watchColumns === "3"}
								/>
								<RadioRhf
									name={columnsPath}
									label="4"
									value="4"
									checked={watchColumns === 4 || watchColumns === "4"}
								/>
								<RadioRhf
									name={columnsPath}
									label="1"
									value="1"
									checked={watchColumns === 1 || watchColumns === "1"}
								/>
							</div>
						</div>
					),
				},
			],
		},
	];

	if (inSidebar) return null;

	return (
		<>
			<ToolbarOptionsButton menuRef={menuRef} />
			<Menu model={items} popup ref={menuRef} style={{ width: 300 }} />
		</>
	);
};
