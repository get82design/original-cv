import { useFormContext } from "react-hook-form";
import { InputTextCv } from "@/components/input-writer/input-text-cv/InputTextCv";
import { PhotoField } from "@/components/photo/PhotoField";
import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import {
	BirthDateContactCell,
	DrivingLicenseContactCell,
	EmailContactCell,
	LocationContactCell,
	PhoneContactCell,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderContactCell";
import {
	HeaderSplitSevenMainContainer,
	HeaderSplitSevenSidebarContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitSevenContainer";
import { FieldNameCv } from "@/features/cv-editor/utils/fields/fieldNameCv";
import { FieldNameHeader } from "@/features/cv-editor/utils/fields/fieldNameHeader";
import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";
import { IntituleCvInput } from "../input-cv/intitule-input/IntituleCvInput";

/**
 * Header split variante Seven (`sectionHeader: "HeaderSplitSeven"` + `headerPlacement: "split"`).
 * Sidebar : photo centrée puis contacts empilés (icône au-dessus de la valeur) · Main : prénom et nom
 * sur deux lignes en police display, étoiles, intitulé.
 */
export const HeaderSplitSevenSidebar = () => {
	const { watch } = useFormContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);

	return (
		<HeaderSplitSevenSidebarContainer
			modelGeneral={watchGeneral}
			photo={
				<PhotoField name={FieldNameCv.photo} stylePhoto={watchGeneral?.stylePhoto} size={170} />
			}
			contacts={[
				<PhoneContactCell key="phone" variant="stacked" />,
				<EmailContactCell key="email" variant="stacked" />,
				<LocationContactCell key="location" variant="stacked" />,
				<BirthDateContactCell key="birth" variant="stacked" />,
				<DrivingLicenseContactCell key="driving" variant="stacked" />,
			]}
		/>
	);
};

export const HeaderSplitSevenMain = () => {
	const { watch } = useFormContext();
	const { setSelectModifInput } = useCreateCvContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchModelHeaderNom = watch(FieldNameHeader.settingsNom);
	const watchModelHeaderPrenom = watch(FieldNameHeader.settingsPrenom);
	const watchSubTitleSettings = watch(FieldNameHeader.settingsSubTitle);

	return (
		<HeaderSplitSevenMainContainer
			modelGeneral={watchGeneral}
			firstNameCompo={
				<InputTextCv
					placeholder="Prénom"
					className="w-full"
					name={FieldNameHeader.prenom}
					onClick={() => setSelectModifInput(FieldNameHeader.settingsPrenom)}
					textColor={watchModelHeaderPrenom?.colorSelect}
					textAlign="left"
					dataInput={{ changeSize: "4px", model: watchModelHeaderPrenom }}
					forceWidthFull={true}
				/>
			}
			lastNameCompo={
				<InputTextCv
					className="w-full"
					placeholder="Nom"
					name={FieldNameHeader.nom}
					onClick={() => setSelectModifInput(FieldNameHeader.settingsNom)}
					textColor={watchModelHeaderNom?.colorSelect}
					textAlign="left"
					dataInput={{ changeSize: "4px", model: watchModelHeaderNom }}
					forceWidthFull={true}
				/>
			}
			subTitleCompo={
				<IntituleCvInput forceWidthFull textAlign={watchSubTitleSettings?.textAlign ?? "left"} />
			}
		/>
	);
};
