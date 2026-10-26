import { useFormContext } from "react-hook-form";
import { InputTextCv } from "@/components/input-writer/input-text-cv/InputTextCv";
import { PhotoField } from "@/components/photo/PhotoField";
import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import {
	HEADER_SPLIT_EIGHT_PHOTO_SIZE,
	HeaderSplitEightMainContainer,
	HeaderSplitEightSidebarContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitEightContainer";
import { FieldNameCv } from "@/features/cv-editor/utils/fields/fieldNameCv";
import { FieldNameHeader } from "@/features/cv-editor/utils/fields/fieldNameHeader";
import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";
import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";
import { EmailInput } from "../input-cv/email-input/EmailCvInput";
import { IntituleCvInput } from "../input-cv/intitule-input/IntituleCvInput";
import { LocationInput } from "../input-cv/location-input/LocationCvInput";
import { PersonalInfoCvInput } from "../input-cv/PersonalInfoCvInput";
import { PhoneInput } from "../input-cv/phone-input/PhoneCvInput";

/**
 * Header split variante Eight (`sectionHeader: "HeaderSplitEight"` + `headerPlacement: "split"`).
 * Sidebar : coordonnées en haut à gauche, sans icône · Main : photo à cheval sur la jonction des
 * colonnes, nom sur deux lignes (prénom puis NOM) et intitulé en capitales.
 */
export const HeaderSplitEightSidebar = () => {
	const { watch } = useFormContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);

	return (
		<HeaderSplitEightSidebarContainer
			modelGeneral={watchGeneral}
			phoneCompo={<PhoneInput />}
			emailCompo={<EmailInput />}
			locationCompo={<LocationInput />}
			drivingLicenseCompo={<PersonalInfoCvInput />}
		/>
	);
};

export const HeaderSplitEightMain = () => {
	const { watch } = useFormContext();
	const { setSelectModifInput } = useCreateCvContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchModelHeaderNom = watch(FieldNameHeader.settingsNom);
	const watchModelHeaderPrenom = watch(FieldNameHeader.settingsPrenom);
	const watchSubTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsSubTitle);

	return (
		<HeaderSplitEightMainContainer
			modelGeneral={watchGeneral}
			photo={
				<PhotoField
					name={FieldNameCv.photo}
					stylePhoto={watchGeneral?.stylePhoto}
					size={HEADER_SPLIT_EIGHT_PHOTO_SIZE}
				/>
			}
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
