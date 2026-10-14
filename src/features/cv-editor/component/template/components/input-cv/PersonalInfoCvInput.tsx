import { BirthDateCvInput } from "./birth-date-input/BirthDateCvInput";
import { DrivingLicenseCvInput } from "./driving-license-input/DrivingLicenseCvInput";

interface PersonalInfoCvInputProps {
	withIcon?: boolean;
	colorIcon?: string;
	textAlign?: "left" | "center" | "right";
}

/** Infos perso du header : âge / date de naissance puis permis / véhiculé. */
export const PersonalInfoCvInput = (props: PersonalInfoCvInputProps) => (
	<div className="flex w-full flex-col gap-1">
		<BirthDateCvInput {...props} />
		<DrivingLicenseCvInput {...props} />
	</div>
);
