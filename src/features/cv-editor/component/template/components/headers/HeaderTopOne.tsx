import { useFormContext } from "react-hook-form";
import { TextareaCv } from "@/components/input-writer/input-textarea-cv/InputTextareaCv";
import { PhotoField } from "@/components/photo/PhotoField";
import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import {
	BirthDateContactCell,
	DrivingLicenseContactCell,
	EmailContactCell,
	LocationContactCell,
	PhoneContactCell,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderContactCell";
import { HeaderTopOneContainer } from "@/features/cv-editor/component/template/components/headers/content/HeaderTopOneContainer";
import { FieldNameCv } from "@/features/cv-editor/utils/fields/fieldNameCv";
import { FieldNameDescription } from "@/features/cv-editor/utils/fields/fieldNameDescription";
import { FieldNameHeader } from "@/features/cv-editor/utils/fields/fieldNameHeader";
import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";
import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";
import { BirthDateCvInput } from "../input-cv/birth-date-input/BirthDateCvInput";
import { DrivingLicenseCvInput } from "../input-cv/driving-license-input/DrivingLicenseCvInput";
import { EmailInput } from "../input-cv/email-input/EmailCvInput";
import { IntituleCvInput } from "../input-cv/intitule-input/IntituleCvInput";
import { LocationInput } from "../input-cv/location-input/LocationCvInput";
import { NomPrenomInput } from "../input-cv/nom-input/NomPrenomInput";
import { PhoneInput } from "../input-cv/phone-input/PhoneCvInput";

/**
 * Header `top` pleine largeur (`sectionHeader: "HeaderTopOne"` + `headerPlacement: "top"`).
 * Avec `layout.descriptionInHeader`, la description est saisie ici (même champ que la section
 * « Description », qui est alors masquée).
 */
export const HeaderTopOne = () => {
	const { watch } = useFormContext();
	const { setSelectModifInput, setSelectInputForm } = useCreateCvContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchDataHeaderTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsTitle);
	const watchDataHeaderSubTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsSubTitle);
	const watchSettingsDescription: BaseTextSettings = watch(FieldNameDescription.settingsContent);
	// Contacts sur deux lignes (titre + valeur, icône à gauche en haut) ou sur une ligne avec icône
	const labeled = watchGeneral?.contactsStyle === "labeled";

	return (
		<HeaderTopOneContainer
			modelGeneral={watchGeneral}
			photo={
				<PhotoField name={FieldNameCv.photo} stylePhoto={watchGeneral?.stylePhoto} size={110} />
			}
			titleCompo={
				<NomPrenomInput
					forceWidthFull
					textAlign={watchDataHeaderTitleSettings?.textAlign ?? "left"}
				/>
			}
			subTitleCompo={
				<IntituleCvInput
					forceWidthFull
					textAlign={watchDataHeaderSubTitleSettings?.textAlign ?? "left"}
				/>
			}
			descriptionCompo={
				watchGeneral?.descriptionInHeader ? (
					<TextareaCv
						name={FieldNameDescription.description}
						onClick={() => {
							setSelectModifInput(FieldNameDescription.settingsContent);
							setSelectInputForm("");
						}}
						placeholder="Laissez une petite description de vous ici"
						textColor={watchSettingsDescription?.colorSelect}
						textAlign={watchSettingsDescription?.textAlign}
						dataInput={{
							changeSize: "1px",
							model: watchSettingsDescription,
						}}
					/>
				) : undefined
			}
			locationCompo={labeled ? <LocationContactCell /> : <LocationInput withIcon inline />}
			emailCompo={labeled ? <EmailContactCell /> : <EmailInput withIcon inline />}
			phoneCompo={labeled ? <PhoneContactCell /> : <PhoneInput withIcon />}
			birthDateCompo={labeled ? <BirthDateContactCell /> : <BirthDateCvInput withIcon />}
			drivingLicenseCompo={
				labeled ? <DrivingLicenseContactCell /> : <DrivingLicenseCvInput withIcon />
			}
		/>
	);
};
