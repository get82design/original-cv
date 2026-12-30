import type { JSX } from "react";
import { useFormContext } from "react-hook-form";
import { InputTextCv } from "@/components/input-writer/input-text-cv/InputTextCv";
import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import { useSectionPart } from "@/features/cv-editor/component/kit-dnd/shared/SectionPartContext";
import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";
import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";
import { TitleSectionContainer } from "./TitleSectionContainer";

/** Titres aérés : sur le conteneur et sur le champ (un champ de saisie peut ne pas hériter l'espacement). */
export const TITLE_WIDE_LETTERS = "tracking-[0.18em] [&_input]:tracking-[0.18em]";

interface TitleSectionProps {
	fieldName: string;
	name: string;
	placeholder: string;
	watchInput: BaseTextSettings;
	icon?: JSX.Element;
	setSectionSelected?: (e: string) => void;
}

export const TitleSection = ({
	fieldName,
	name,
	placeholder,
	watchInput,
	icon,
	setSectionSelected,
}: TitleSectionProps) => {
	const { setSelectModifInput, setSelectInputForm } = useCreateCvContext();
	const { watch } = useFormContext();
	const { isContinuation } = useSectionPart();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchSlugTemplate = watch(FieldNameLayoutGeneral.slugTemplate);
	const watchTextTransform = watch(FieldNameLayoutGeneral.textTransform);
	const wideLetters = watchGeneral?.titleSection?.letterSpacing === "wide";
	// Suite d’une section sur la page suivante : le titre n’est affiché qu’au début
	if (isContinuation) return null;
	return (
		<TitleSectionContainer
			icon={icon}
			inputOutput={
				<InputTextCv
					placeholder={placeholder}
					name={name}
					onClick={() => {
						setSelectModifInput(fieldName);
						setSelectInputForm("");
						setSectionSelected?.("");
					}}
					textColor={watchInput?.colorSelect}
					textAlign={watchInput?.textAlign || "left"}
					dataInput={{
						changeSize: "2px",
						model: watchInput,
					}}
					className={`w-full mt-1 ${watchTextTransform ? watchTextTransform : ""} ${
						wideLetters ? TITLE_WIDE_LETTERS : ""
					}`}
					forceWidthFull={true}
				/>
			}
			general={watchGeneral}
			modelName={watchSlugTemplate}
		/>
	);
};
