import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { MdCake, MdDirectionsCar, MdLocationPin, MdOutlineEmail, MdPhone } from "react-icons/md";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import { isPrintEmpty } from "@/features/cv-editor/print/isPrintEmpty";
import { FieldNameHeader } from "@/features/cv-editor/utils/fields/fieldNameHeader";
import { hasDrivingLicenseInfo } from "@/features/cv-editor/utils/formatDrivingLicenseLine";
import { useInputCvColor } from "@/features/cv-editor/utils/utilsCv/color";
import { useChangeTextFormat } from "@/features/cv-editor/utils/utilsCv/font";
import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";
import type { BirthDateDisplay, DrivingLicense } from "@/services/schemas/enums";
import { formatBirthDateLine } from "@/utils/birthDate";
import { BirthDateCvInput } from "../../input-cv/birth-date-input/BirthDateCvInput";
import { DrivingLicenseCvInput } from "../../input-cv/driving-license-input/DrivingLicenseCvInput";
import { EmailInput } from "../../input-cv/email-input/EmailCvInput";
import { LocationInput } from "../../input-cv/location-input/LocationCvInput";
import { PhoneInput } from "../../input-cv/phone-input/PhoneCvInput";

/**
 * - `side` : titre au-dessus de la valeur, icône à gauche alignée en haut (`contactsStyle: "labeled"`).
 * - `stacked` : icône centrée au-dessus de la valeur, sans titre (sidebar de HeaderSplitSeven).
 */
export type HeaderContactVariant = "side" | "stacked";

interface HeaderContactCellProps {
	icon: ReactNode;
	/** Titre de la valeur (« Adresse », « E-mail »…), au-dessus d'elle (variante `side` seulement). */
	label: string;
	/** Valeur vide : la cellule disparaît à l'impression (l'éditeur la garde pour la saisie). */
	empty: boolean;
	variant?: HeaderContactVariant;
	children: ReactNode;
}

/**
 * Contact en cellule : titre puis valeur avec l'icône à gauche en haut (`side`), ou icône au-dessus
 * de la valeur, centrés (`stacked`). Les couleurs et tailles suivent les réglages du texte du header.
 */
export const HeaderContactCell = ({
	icon,
	label,
	empty,
	variant = "side",
	children,
}: HeaderContactCellProps) => {
	const { watch } = useFormContext();
	const isPrint = useCvPrintChrome() != null;
	const settings: BaseTextSettings = watch(FieldNameHeader.settingsContent);
	const textCss = useInputCvColor(settings?.colorSelect ?? "black");
	const { getSize } = useChangeTextFormat({ changeSize: "1px", model: settings });

	if (isPrint && empty) return null;

	const color = textCss ? `var(--${textCss})` : undefined;

	if (variant === "stacked") {
		return (
			<div className="flex w-full min-w-0 flex-col items-center gap-1 text-center">
				<span aria-hidden style={{ color, fontSize: `calc(${getSize()} + 10px)`, lineHeight: 1 }}>
					{icon}
				</span>
				{children}
			</div>
		);
	}

	return (
		<div className="flex min-w-0 items-start gap-2">
			<span
				aria-hidden
				className="shrink-0"
				style={{
					color,
					fontSize: `calc(${getSize()} + 4px)`,
					lineHeight: 1,
					marginTop: "1px",
				}}
			>
				{icon}
			</span>
			<div className="flex min-w-0 flex-col">
				<span
					style={{
						fontSize: `calc(${getSize()} - 2px)`,
						fontWeight: 600,
						lineHeight: 1.2,
						opacity: 0.65,
						color,
					}}
				>
					{label}
				</span>
				{children}
			</div>
		</div>
	);
};

interface ContactCellProps {
	variant?: HeaderContactVariant;
}

/** Alignement des valeurs : centrées en variante `stacked`, à gauche sinon (et largeur au contenu). */
const stackedProps = (variant: HeaderContactVariant) =>
	variant === "stacked" ? ({ textAlign: "center" } as const) : ({ inline: true } as const);

/** Cellules de contact prêtes à l'emploi (valeurs lues dans le CV, icônes dans la cellule). */
export const LocationContactCell = ({ variant = "side" }: ContactCellProps) => {
	const { watch } = useFormContext();
	return (
		<HeaderContactCell
			icon={<MdLocationPin />}
			label="Adresse"
			variant={variant}
			empty={isPrintEmpty(watch(FieldNameHeader.location))}
		>
			<LocationInput {...stackedProps(variant)} />
		</HeaderContactCell>
	);
};

export const EmailContactCell = ({ variant = "side" }: ContactCellProps) => {
	const { watch } = useFormContext();
	return (
		<HeaderContactCell
			icon={<MdOutlineEmail />}
			label="E-mail"
			variant={variant}
			empty={isPrintEmpty(watch(FieldNameHeader.email))}
		>
			<EmailInput {...stackedProps(variant)} />
		</HeaderContactCell>
	);
};

export const PhoneContactCell = ({ variant = "side" }: ContactCellProps) => {
	const { watch } = useFormContext();
	return (
		<HeaderContactCell
			icon={<MdPhone />}
			label="Téléphone"
			variant={variant}
			empty={isPrintEmpty(watch(FieldNameHeader.phone))}
		>
			<PhoneInput textAlign={variant === "stacked" ? "center" : "left"} />
		</HeaderContactCell>
	);
};

export const BirthDateContactCell = ({ variant = "side" }: ContactCellProps) => {
	const { watch } = useFormContext();
	const display = (watch(FieldNameHeader.birthDateDisplay) ?? "none") as BirthDateDisplay;
	const line = formatBirthDateLine(
		watch(FieldNameHeader.birthDate) as string | null | undefined,
		display,
	);
	return (
		<HeaderContactCell
			icon={<MdCake />}
			label={display === "date" ? "Naissance" : "Âge"}
			variant={variant}
			empty={!line}
		>
			<BirthDateCvInput textAlign={variant === "stacked" ? "center" : "left"} />
		</HeaderContactCell>
	);
};

export const DrivingLicenseContactCell = ({ variant = "side" }: ContactCellProps) => {
	const { watch } = useFormContext();
	const licenses = (watch(FieldNameHeader.drivingLicenses) ?? []) as DrivingLicense[];
	const hasVehicle = Boolean(watch(FieldNameHeader.hasVehicle));
	return (
		<HeaderContactCell
			icon={<MdDirectionsCar />}
			label="Permis"
			variant={variant}
			empty={!hasDrivingLicenseInfo(licenses, hasVehicle)}
		>
			<DrivingLicenseCvInput textAlign={variant === "stacked" ? "center" : "left"} />
		</HeaderContactCell>
	);
};
