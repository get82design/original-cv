import { useFormContext } from "react-hook-form";
import { PhotoField } from "@/components/photo/PhotoField";
import {
	HeaderSplitFourMainContainer,
	HeaderSplitFourSidebarContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitFourContainer";
import { FieldNameCv } from "@/features/cv-editor/utils/fields/fieldNameCv";
import { FieldNameHeader } from "@/features/cv-editor/utils/fields/fieldNameHeader";
import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";
import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";
import { EmailInput } from "../input-cv/email-input/EmailCvInput";
import { IntituleCvInput } from "../input-cv/intitule-input/IntituleCvInput";
import { LocationInput } from "../input-cv/location-input/LocationCvInput";
import { NomPrenomInput } from "../input-cv/nom-input/NomPrenomInput";
import { PersonalInfoCvInput } from "../input-cv/PersonalInfoCvInput";
import { PhoneInput } from "../input-cv/phone-input/PhoneCvInput";

/**
 * Header split variante Four (`sectionHeader: "HeaderSplitFour"` + `headerPlacement: "split"`).
 * Sidebar : photo, puis contacts plus bas · Main : nom + intitulé dans un bandeau gris qui déborde
 * à gauche jusqu'au trait de colonne. Le triangle derrière la photo vient des décors du layout.
 */
export const HeaderSplitFourSidebar = () => {
	const { watch } = useFormContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchDataHeaderContentSettings: BaseTextSettings = watch(FieldNameHeader.settingsContent);
	const contactAlign = watchDataHeaderContentSettings?.textAlign === "right" ? "right" : "left";

	return (
		<HeaderSplitFourSidebarContainer
			modelGeneral={watchGeneral}
			photo={
				<PhotoField name={FieldNameCv.photo} stylePhoto={watchGeneral?.stylePhoto} size={140} />
			}
			emailCompo={<EmailInput withIcon textAlign={contactAlign} />}
			phoneCompo={<PhoneInput withIcon textAlign={contactAlign} />}
			locationCompo={<LocationInput withIcon textAlign={contactAlign} />}
			drivingLicenseCompo={<PersonalInfoCvInput withIcon textAlign={contactAlign} />}
		/>
	);
};

export const HeaderSplitFourMain = () => {
	const { watch } = useFormContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchDataHeaderTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsTitle);
	const watchDataHeaderSubTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsSubTitle);

	return (
		<HeaderSplitFourMainContainer
			modelGeneral={watchGeneral}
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
		/>
	);
};
