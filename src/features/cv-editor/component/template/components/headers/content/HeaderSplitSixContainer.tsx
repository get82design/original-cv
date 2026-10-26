import type { JSX } from "react";
import { GetPrimaryColor } from "@/features/cv-editor/utils/utilsCv/color";
import { ChangeSpaceDocumentApercu } from "@/features/cv-editor/utils/utilsCv/marge";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";
import { HeaderSubTitleFont, HeaderTitleFont } from "../utils/roleFont";

/**
 * Débord du trait vers la gauche, sur l'écart entre la sidebar et le main
 * (`gap-6` du layout 2 colonnes = 24 px) : le trait part du bord de la sidebar.
 */
export const HEADER_SPLIT_SIX_STRIPE_BLEED_PX = 24;

/** Rapprochement du nom de famille vers le prénom (marge négative : réduit l'interligne des deux lignes). */
export const HEADER_SPLIT_SIX_NAME_GAP_PX = -8;

/** Épaisseur du trait derrière le nom (12 px à l'origine, +5 px). */
export const HEADER_SPLIT_SIX_STRIPE_HEIGHT_PX = 17;

interface HeaderSplitSixSidebarContainerProps {
	modelGeneral: TemplateLayout;
	emailCompo: JSX.Element;
	phoneCompo: JSX.Element;
	locationCompo: JSX.Element;
	drivingLicenseCompo: JSX.Element;
}

/** Slot sidebar de HeaderSplitSix : les coordonnées seulement (la photo est dans la colonne principale). */
export const HeaderSplitSixSidebarContainer = ({
	modelGeneral,
	emailCompo,
	phoneCompo,
	locationCompo,
	drivingLicenseCompo,
}: HeaderSplitSixSidebarContainerProps) => {
	return (
		<div
			className={`w-full flex flex-col gap-0.5 pb-4 ${ChangeSpaceDocumentApercu(modelGeneral?.space)}`}
		>
			{phoneCompo}
			{emailCompo}
			{locationCompo}
			{drivingLicenseCompo}
		</div>
	);
};

interface HeaderSplitSixMainContainerProps {
	modelGeneral: TemplateLayout;
	photo: JSX.Element;
	/** Première ligne du nom (prénom, trait léger). */
	firstNameCompo: JSX.Element;
	/** Deuxième ligne du nom (nom de famille, gras), traversée à moitié par un trait. */
	lastNameCompo: JSX.Element;
	subTitleCompo: JSX.Element;
}

/**
 * Couleur du trait : la couleur du CV avec **la même nuance que la sidebar** (`sidebarTheme.shadeBgColor`
 * quand la sidebar est teintée de la couleur du CV), donc un ton clair lisible derrière le nom.
 * Sans sidebar teintée, la couleur du CV telle quelle.
 */
export function headerSplitSixStripeToken(
	primaryColor: string,
	sidebarTheme: TemplateLayout["sidebarTheme"],
): string {
	const hue = primaryColor.split("-")[0] ?? primaryColor;
	if (hue === "black" || hue === "white") return hue;
	if (sidebarTheme?.bgColor === "primaryColor" && sidebarTheme.shadeBgColor) {
		return `${hue}${sidebarTheme.shadeBgColor}`;
	}
	return primaryColor;
}

/**
 * Slot colonne principale de HeaderSplitSix : à gauche le nom sur deux lignes (un trait de la couleur
 * du CV, de la nuance de la sidebar, passe à moitié derrière le nom de famille, depuis le bord de la
 * sidebar) et l'intitulé espacé ; à droite la photo.
 */
export const HeaderSplitSixMainContainer = ({
	modelGeneral,
	photo,
	firstNameCompo,
	lastNameCompo,
	subTitleCompo,
}: HeaderSplitSixMainContainerProps) => {
	const primaryColor = GetPrimaryColor();
	const stripeToken = headerSplitSixStripeToken(primaryColor, modelGeneral?.sidebarTheme);

	return (
		<div
			className={`w-full flex items-start justify-between gap-5 pb-4 ${ChangeSpaceDocumentApercu(
				modelGeneral?.space,
			)}`}
		>
			<div className="min-w-0 flex-1 flex flex-col">
				<HeaderTitleFont>
					<div className="w-full">{firstNameCompo}</div>
					{/* Le trait est posé avant le nom dans le DOM : le texte (positionné) passe par-dessus. */}
					<div className="relative w-full" style={{ marginTop: HEADER_SPLIT_SIX_NAME_GAP_PX }}>
						<span
							aria-hidden
							className="absolute"
							style={{
								left: -HEADER_SPLIT_SIX_STRIPE_BLEED_PX,
								right: 0,
								bottom: "14%",
								height: HEADER_SPLIT_SIX_STRIPE_HEIGHT_PX,
								backgroundColor: `var(--${stripeToken})`,
							}}
						/>
						<div className="relative w-full">{lastNameCompo}</div>
					</div>
				</HeaderTitleFont>
				<HeaderSubTitleFont>
					<div className="w-full mt-1 uppercase [&_input]:tracking-[0.2em] [&_textarea]:uppercase [&_textarea]:tracking-[0.2em]">
						{subTitleCompo}
					</div>
				</HeaderSubTitleFont>
			</div>
			{modelGeneral?.withPhoto && <div className="shrink-0">{photo}</div>}
		</div>
	);
};
