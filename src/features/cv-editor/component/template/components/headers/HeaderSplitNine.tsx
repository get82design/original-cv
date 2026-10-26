import { useFormContext } from "react-hook-form";
import { PhotoField } from "@/components/photo/PhotoField";
import {
	HEADER_SPLIT_NINE,
	HeaderSplitNineMainContainer,
	HeaderSplitNineSidebarContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitNineContainer";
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
 * Header split variante Nine (`sectionHeader: "HeaderSplitNine"` + `headerPlacement: "split"`).
 * Un bandeau de couleur traverse la page (grande colonne puis sidebar) ; la photo le chevauche à
 * gauche, le nom et l'intitulé (blancs) sont dedans ; les coordonnées sont en sidebar, sous un titre
 * encadré, avec des icônes de la couleur du bandeau.
 * Prévu pour `sidebarSide: "right"` (la sidebar est à droite de la grande colonne).
 */
export const HeaderSplitNineSidebar = () => {
	const { watch } = useFormContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);

	return (
		<HeaderSplitNineSidebarContainer
			modelGeneral={watchGeneral}
			contacts={[
				<PhoneInput key="phone" withIcon />,
				<EmailInput key="email" withIcon />,
				<LocationInput key="location" withIcon />,
				<PersonalInfoCvInput key="personal" withIcon />,
			]}
		/>
	);
};

export const HeaderSplitNineMain = () => {
	const { watch } = useFormContext();
	const watchGeneral = watch(FieldNameLayoutGeneral.layout);
	const watchTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsTitle);
	const watchSubTitleSettings: BaseTextSettings = watch(FieldNameHeader.settingsSubTitle);

	return (
		<HeaderSplitNineMainContainer
			modelGeneral={watchGeneral}
			photo={
				<PhotoField
					name={FieldNameCv.photo}
					stylePhoto={watchGeneral?.stylePhoto}
					size={HEADER_SPLIT_NINE.photoSize}
				/>
			}
			titleCompo={
				<NomPrenomInput forceWidthFull textAlign={watchTitleSettings?.textAlign ?? "left"} />
			}
			subTitleCompo={
				<IntituleCvInput forceWidthFull textAlign={watchSubTitleSettings?.textAlign ?? "left"} />
			}
		/>
	);
};
