import { Menu } from "primereact/menu";
import { useRef } from "react";
import { useFormContext } from "react-hook-form";
import { RadioRhf } from "@/components/input/radio/RadioRhf";
import { ToolbarOptionsButton } from "@/features/cv-editor/component/template/components/common-compo/section/ToolbarOptionsButton";
import { useModuleColumnWidth } from "@/features/cv-editor/hooks/useModuleColumnWidth";
import { commitCvFormHistory } from "@/features/cv-editor/utils/cvFormHistoryCommit";
import { moduleField } from "@/features/cv-editor/utils/fields/moduleField";
import { skillGroupOptions } from "@/features/cv-editor/utils/utilsCv/cols";

export const SkillGroupSectionMenu = () => {
	const menuRef = useRef<Menu>(null);
	const { watch } = useFormContext();
	const modules = watch("modules");
	const pathDesign = moduleField(modules, "skill", "settings", "content");

	// → modules.{i}.settings.content
	const columnsPath = `${pathDesign}.groupColumns`;
	const groupOptions = skillGroupOptions(useModuleColumnWidth("skill"));
	const watchColumns = watch(columnsPath);
	const items = [
		{
			label: "Options",
			items: [
				{
					template: (
						<div className="flex flex-col py-1 px-4 gap-2">
							<p>Nombre de colonnes</p>
							<div className="grid grid-cols-3 gap-6">
								{([1, 2, 3] as const).map((n) => (
									<RadioRhf
										key={n}
										name={columnsPath}
										label={String(n)}
										value={n}
										checked={Number(watchColumns) === n}
										disabled={!groupOptions.includes(n)}
										onChange={() => commitCvFormHistory()}
									/>
								))}
							</div>
							{groupOptions.length < 3 && (
								<small className="text-muted-color">
									Choix grisés : trop larges pour cette mise en page.
								</small>
							)}
						</div>
					),
				},
			],
		},
	];
	return (
		<>
			<ToolbarOptionsButton menuRef={menuRef} />
			<Menu model={items} popup ref={menuRef} style={{ width: 300 }} />
		</>
	);
};
