import { useFormContext } from "react-hook-form";
import { InputTextCv } from "@/components/input-writer/input-text-cv/InputTextCv";
import { PhotoField } from "@/components/photo/PhotoField";
import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import {
	HeaderSplitSixMainContainer,
	HeaderSplitSixSidebarContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitSixContainer";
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
 * Header split variante Six (`sectionHeader: "HeaderSplitSix"` + `headerPlacement: "split"`).
 * Sidebar : coordonnées · Main : prénom et nom sur deux lignes (nom traversé à moitié par un trait de la couleur du CV), intitulé espacé,
 * photo à droite.
 */
export const HeaderSplitSixSidebar = () => {
	const { watch } = useFormContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchDataHeaderContentSettings: BaseTextSettings = watch(FieldNameHeader.settingsContent);
	const contactAlign = watchDataHeaderContentSettings?.textAlign === "right" ? "right" : "left";

	return (
		<HeaderSplitSixSidebarContainer
			modelGeneral={watchGeneral}
			emailCompo={<EmailInput withIcon textAlign={contactAlign} />}
			phoneCompo={<PhoneInput withIcon textAlign={contactAlign} />}
			locationCompo={<LocationInput withIcon textAlign={contactAlign} />}
			drivingLicenseCompo={<PersonalInfoCvInput withIcon textAlign={contactAlign} />}
		/>
	);
};

export const HeaderSplitSixMain = () => {
	const { watch } = useFormContext();
	const { setSelectModifInput } = useCreateCvContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchModelHeaderNom = watch(FieldNameHeader.settingsNom);
	const watchModelHeaderPrenom = watch(FieldNameHeader.settingsPrenom);
	const watchDataHeaderSubTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsSubTitle);

	return (
		<HeaderSplitSixMainContainer
			modelGeneral={watchGeneral}
			photo={
				<PhotoField name={FieldNameCv.photo} stylePhoto={watchGeneral?.stylePhoto} size={150} />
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
				<IntituleCvInput
					forceWidthFull
					textAlign={watchDataHeaderSubTitleSettings?.textAlign ?? "left"}
				/>
			}
		/>
	);
};
