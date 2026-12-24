import { useFormContext } from "react-hook-form";
import { MdLocationPin } from "react-icons/md";
import { InputTextCv } from "@/components/input-writer/input-text-cv/InputTextCv";
import { TextareaCv } from "@/components/input-writer/input-textarea-cv/InputTextareaCv";
import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import { isPrintEmpty } from "@/features/cv-editor/print/isPrintEmpty";
import { FieldNameHeader } from "@/features/cv-editor/utils/fields/fieldNameHeader";
import { useInputCvColor } from "@/features/cv-editor/utils/utilsCv/color";
import { GetAlignementHeader } from "@/features/cv-editor/utils/utilsCv/marge";
import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";

interface LocationInputProps {
	withIcon?: boolean;
	/** Override hex sans # (ex. "000000"). Sinon = couleur du texte (fg colonne inclus). */
	colorIcon?: string;
	textAlign?: "left" | "center" | "right";
	/** Largeur au contenu, pour une ligne de contacts (HeaderTwo). */
	inline?: boolean;
}

export const LocationInput = ({
	withIcon,
	colorIcon,
	textAlign = "left",
	inline = false,
}: LocationInputProps) => {
	const { watch } = useFormContext();
	const { setSelectModifInput, setSelectInputForm } = useCreateCvContext();
	const isPrint = useCvPrintChrome() != null;
	const iconAfter = textAlign === "right";
	const watchModelHeaderContent: BaseTextSettings = watch(FieldNameHeader.settingsContent);
	const location = watch(FieldNameHeader.location);
	const textCss = useInputCvColor(watchModelHeaderContent?.colorSelect ?? "black");
	const iconColor = colorIcon ? `#${colorIcon}` : textCss ? `var(--${textCss})` : undefined;

	const icon = withIcon ? <MdLocationPin style={{ color: iconColor }} /> : null;

	if (isPrint && isPrintEmpty(location)) return null;

	return (
		<div
			className={`${inline ? "w-auto shrink-0" : "w-full"} flex ${GetAlignementHeader(textAlign)} gap-2 items-center [&>svg]:shrink-0`}
		>
			{!iconAfter && icon}
			{inline ? (
				<InputTextCv
					placeholder="Location"
					name={FieldNameHeader.location}
					onClick={() => {
						setSelectModifInput(FieldNameHeader.settingsContent);
						setSelectInputForm("");
					}}
					textColor={watchModelHeaderContent?.colorSelect}
					textAlign={textAlign}
					dataInput={{
						changeSize: "1px",
						model: watchModelHeaderContent,
					}}
				/>
			) : (
				// Un e-mail ou une ville longue passe à la ligne au lieu d’être coupé
				<TextareaCv
					singleLine
					fitContent="text"
					placeholder="Location"
					name={FieldNameHeader.location}
					onClick={() => {
						setSelectModifInput(FieldNameHeader.settingsContent);
						setSelectInputForm("");
					}}
					textColor={watchModelHeaderContent?.colorSelect}
					textAlign={textAlign}
					dataInput={{
						changeSize: "1px",
						model: watchModelHeaderContent,
					}}
				/>
			)}
			{iconAfter && icon}
		</div>
	);
};
