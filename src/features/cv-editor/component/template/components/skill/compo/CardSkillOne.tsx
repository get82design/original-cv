import type { ListItem } from "@utils/type";
import type { JSX } from "react";
import { useFormContext } from "react-hook-form";
import { TextareaCv } from "@/components/input-writer/input-textarea-cv/InputTextareaCv";
import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import { commitCvFormHistory } from "@/features/cv-editor/utils/cvFormHistoryCommit";
import { SectionItemShell } from "../../common-compo/section/SectionItemShell";
import { RatingCvInput } from "../../input-cv/rating-cv/RatingCvInput";

export type CardSkillOneProps = {
	index: number;
	item: ListItem<unknown>;
	groupIndex: number;
	setItemSelected: (e: string) => void;
	itemSelected: string;
	itemName: string;
	clientKeyGroup: string;
};

export const CardSkillOne = ({
	index,
	item,
	groupIndex,
	setItemSelected,
	itemSelected,
	itemName,
	clientKeyGroup,
}: CardSkillOneProps) => {
	const { watch, getValues, setValue } = useFormContext();
	const { setSelectModifInput, setSelectInputForm } = useCreateCvContext();

	const pathContent = `datas.skillGroup.content.${groupIndex}.content.skills.${index}.content`;
	const watchModelSkill = watch(`datas.skillGroup.content.${groupIndex}.content.settings.skills`);
	const watchDesignSkill = watch(`datas.skillGroup.content.${groupIndex}.content.settings.design`);

	const deleteItem = (itemToDelete: ListItem<unknown>) => {
		const list = (getValues(itemName) ?? []) as ListItem<unknown>[];

		const newList = list
			.filter((entry) => entry.clientKey !== itemToDelete.clientKey)
			.map((entry, i) => ({ ...entry, order: i + 1 }));

		commitCvFormHistory();
		setValue(itemName, newList, { shouldDirty: true, shouldTouch: true });

		// si on supprime l'élément sélectionné → basculer sur un autre / le groupe
		if (itemSelected === itemToDelete.clientKey) {
			setItemSelected(newList[0]?.clientKey ?? clientKeyGroup);
		}
	};

	return (
		<SectionItemShell
			clientKey={item.clientKey}
			sectionId="skill"
			containerId={clientKeyGroup} // id du groupe parent, pas "skillGroup"
			path={itemName} // path de la liste skills
			sortableType="subcard"
			sortableData={{
				type: "subcard", // override le "card" du shell
				groupIndex,
			}}
			itemSelected={itemSelected}
			setItemSelected={setItemSelected}
			modifMatch="skill"
			onDelete={() => deleteItem(item)}
			// pas de leading / toolbarExtra
		>
			<ContentSkillContainer
				skillCompo={
					<TextareaCv
						placeholder="Skill"
						onClick={() => {
							setSelectModifInput(`datas.skillGroup.content.${groupIndex}.content.settings.skills`);
							setSelectInputForm("");
						}}
						className="block"
						textAlign="left"
						name={`${pathContent}.name`}
						textColor={watchModelSkill?.colorSelect}
						dataInput={{
							changeSize: "2px",
							model: watchModelSkill,
						}}
					/>
				}
				levelCompo={<RatingCvInput name={`${pathContent}.level`} design={watchDesignSkill} />}
			/>
		</SectionItemShell>
	);
};

interface ContentSkillContainerProps {
	skillCompo: JSX.Element;
	levelCompo: JSX.Element;
}

export const ContentSkillContainer = ({ skillCompo, levelCompo }: ContentSkillContainerProps) => {
	return (
		<div className="w-full flex items-center gap-2 px-2 relative mt-1">
			{/* le nom passe à la ligne ; max-w garde le niveau près du nom */}
			<div className="flex-1 min-w-0 max-w-44">{skillCompo}</div>
			<div className="shrink-0">{levelCompo}</div>
		</div>
	);
};
