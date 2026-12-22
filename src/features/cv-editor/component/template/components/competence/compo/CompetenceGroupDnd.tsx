import { horizontalListSortingStrategy, SortableContext } from "@dnd-kit/sortable";
import type { ListItem } from "@utils/type";
import { Button } from "primereact/button";
import { useFormContext } from "react-hook-form";
import { MdAdd } from "react-icons/md";
import { ToggleAfficherCacher } from "@/components/input/toggle-button/AfficherCacher";
import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import { useModuleColumnWidth } from "@/features/cv-editor/hooks/useModuleColumnWidth";
import { commitCvFormHistory } from "@/features/cv-editor/utils/cvFormHistoryCommit";
import { FieldNameCompetence } from "@/features/cv-editor/utils/fields/fieldNameCompetence";
import { COL_CLASS, competenceGroupColumns } from "@/features/cv-editor/utils/utilsCv/cols";
import type { CompetenceGroupItemContentInput } from "@/services/schemas/cvSave.schema";
import type { GroupCompetenceCardProps } from "../../../register/competence/GroupCompetenceCardRegister";

interface CompetenceGroupDndProps {
	watchCompetences: ListItem<CompetenceGroupItemContentInput>[];
	itemSelected: string;
	setItemSelected: (e: string) => void;
	createNewItem: () => ListItem<CompetenceGroupItemContentInput>;
	GroupCardComponent: React.ComponentType<GroupCompetenceCardProps>;
}

//! Penser le composant qui possède plusieurs zones de plusieurs Competences qui peuvent dnd entre eux dans la zone
//! Mais ce même composant doit pouvoir dnd les différents zones de Competences

export const CompetenceGroupDnd = ({
	watchCompetences,
	itemSelected,
	setItemSelected,
	createNewItem,
	GroupCardComponent,
}: CompetenceGroupDndProps) => {
	const { sectionSelected, setSectionSelected } = useCreateCvContext();
	const { setValue } = useFormContext();
	const groupCols = competenceGroupColumns(useModuleColumnWidth("competence"));

	const itemsMenu = (idx: number) => {
		return [
			{
				label: "Options",
				items: [
					{
						template: (
							<div className="flex justify-between py-1 px-4 items-center">
								<p>Nom du groupe</p>
								<ToggleAfficherCacher
									name={`datas.competenceGroup.content.${idx}.content.settings.withGroupTitle`}
								/>
							</div>
						),
					},
				],
			},
		];
	};

	const showAddGroup = sectionSelected === "section-competence";

	return (
		<SortableContext
			items={watchCompetences.map((s) => s.clientKey)}
			strategy={horizontalListSortingStrategy}
		>
			<div className={`competences-grid grid ${COL_CLASS[groupCols]} gap-2`}>
				{watchCompetences.map((competence, index) => (
					// biome-ignore lint/a11y/noStaticElementInteractions: carte : enfants déjà interactifs
					// biome-ignore lint/a11y/useKeyWithClickEvents: sélection d'item
					<div
						className="competence-group-card w-full"
						key={competence.clientKey}
						onClick={(e) => {
							e.stopPropagation();
							setItemSelected(competence.clientKey);
							setSectionSelected("section-competence"); // global : sa section
						}}
					>
						<GroupCardComponent
							index={index}
							item={competence}
							itemSelected={itemSelected} // local
							setItemSelected={setItemSelected} // local
							itemsMenu={itemsMenu}
						/>
					</div>
				))}
				{showAddGroup && (
					<Button
						type="button"
						outlined
						size="small"
						className="flex gap-2"
						onClick={(e) => {
							e.stopPropagation();
							const fresh = createNewItem();
							commitCvFormHistory();
							setValue(
								FieldNameCompetence.content,
								[...watchCompetences, { ...fresh, order: watchCompetences.length + 1 }],
								{ shouldDirty: true },
							);
						}}
					>
						<MdAdd /> <span>Ajouter un groupe</span>
					</Button>
				)}
			</div>
		</SortableContext>
	);
};
