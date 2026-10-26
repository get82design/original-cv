import { useFormContext } from "react-hook-form";
import { PhotoField } from "@/components/photo/PhotoField";
import {
	HEADER_TOP_TWO_PHOTO_SIZE,
	HeaderTopTwoContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderTopTwoContainer";
import { FieldNameCv } from "@/features/cv-editor/utils/fields/fieldNameCv";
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
 * Header `top` à carte (`sectionHeader: "HeaderTopTwo"` + `headerPlacement: "top"`) : carte arrondie
 * de la couleur du CV avec nom, intitulé et cinq coordonnées sans icône (téléphone, e-mail, adresse, âge, permis) ; photo ronde qui la chevauche.
 */
export const HeaderTopTwo = () => {
	const { watch } = useFormContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsTitle);
	const watchSubTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsSubTitle);

	return (
		<HeaderTopTwoContainer
			modelGeneral={watchGeneral}
			photo={
				<PhotoField
					name={FieldNameCv.photo}
					stylePhoto={watchGeneral?.stylePhoto}
					size={HEADER_TOP_TWO_PHOTO_SIZE}
				/>
			}
			titleCompo={
				<NomPrenomInput forceWidthFull textAlign={watchTitleSettings?.textAlign ?? "left"} />
			}
			subTitleCompo={
				<IntituleCvInput forceWidthFull textAlign={watchSubTitleSettings?.textAlign ?? "left"} />
			}
			contacts={[
				<PhoneInput key="phone" />,
				<EmailInput key="email" inline />,
				<LocationInput key="location" inline />,
				<BirthDateCvInput key="birthDate" />,
				<DrivingLicenseCvInput key="drivingLicense" />,
			]}
		/>
	);
};
