import type { JSX } from "react";
import { ChangeSpaceDocumentApercu } from "@/features/cv-editor/utils/utilsCv/marge";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";
import { HeaderSubTitleFont, HeaderTitleFont } from "../utils/roleFont";

/** Côté de la photo (px), bordure comprise. */
export const HEADER_SPLIT_EIGHT_PHOTO_SIZE = 200;

/** Écart entre la sidebar et la colonne principale (`gap-6` du layout 2 colonnes). */
const COLUMN_GAP_PX = 24;

/**
 * Part de la photo qui déborde dans la sidebar : la photo est centrée sur la jonction des colonnes
 * (milieu de l'écart), donc elle avance de la moitié de sa largeur moins la moitié de l'écart.
 */
export const HEADER_SPLIT_EIGHT_PHOTO_OVERHANG_PX =
	HEADER_SPLIT_EIGHT_PHOTO_SIZE / 2 + COLUMN_GAP_PX / 2;

/** Rapprochement de la 2e ligne du nom vers la 1re (marge négative). */
export const HEADER_SPLIT_EIGHT_NAME_GAP_PX = -6;

/** Marge de respiration entre le texte de la sidebar et la photo. */
const PHOTO_BREATHING_PX = 12;

interface HeaderSplitEightSidebarContainerProps {
	modelGeneral: TemplateLayout;
	emailCompo: JSX.Element;
	phoneCompo: JSX.Element;
	locationCompo: JSX.Element;
	drivingLicenseCompo: JSX.Element;
}

/**
 * Slot sidebar de HeaderSplitEight : les coordonnées en haut à gauche, sans icône.
 *
 * - Le texte s'arrête avant la photo, qui déborde dans la sidebar : marge droite = part de la photo
 *   qui recouvre la zone de texte (selon la marge de page, `--page-pad`), plus un peu d'air.
 * - Le bloc fait au moins la hauteur de la photo : les sections de la sidebar commencent sous elle.
 */
export const HeaderSplitEightSidebarContainer = ({
	modelGeneral,
	emailCompo,
	phoneCompo,
	locationCompo,
	drivingLicenseCompo,
}: HeaderSplitEightSidebarContainerProps) => {
	// Bord droit de la zone de texte = bord de la colonne − marge de page ; la photo commence à
	// (bord de la colonne − part qui déborde). Ce qui recouvre la zone = part qui déborde − marge.
	const overlap = `max(0px, calc(${HEADER_SPLIT_EIGHT_PHOTO_OVERHANG_PX}px - var(--page-pad)))`;

	return (
		<div
			className={`w-full flex flex-col gap-0.5 pb-4 ${ChangeSpaceDocumentApercu(modelGeneral?.space)}`}
			style={{
				minHeight: HEADER_SPLIT_EIGHT_PHOTO_SIZE + 24,
				paddingRight: `calc(${overlap} + ${PHOTO_BREATHING_PX}px)`,
			}}
		>
			{phoneCompo}
			{emailCompo}
			{locationCompo}
			{drivingLicenseCompo}
		</div>
	);
};

interface HeaderSplitEightMainContainerProps {
	modelGeneral: TemplateLayout;
	photo: JSX.Element;
	/** Première ligne du nom (prénom). */
	firstNameCompo: JSX.Element;
	/** Deuxième ligne du nom (NOM, en capitales). */
	lastNameCompo: JSX.Element;
	subTitleCompo: JSX.Element;
}

/**
 * Slot colonne principale de HeaderSplitEight : la photo, à cheval sur la jonction des colonnes (elle
 * avance dans la sidebar de `HEADER_SPLIT_EIGHT_PHOTO_OVERHANG_PX`, par-dessus son fond), puis le nom
 * sur deux lignes et l'intitulé en capitales.
 */
export const HeaderSplitEightMainContainer = ({
	modelGeneral,
	photo,
	firstNameCompo,
	lastNameCompo,
	subTitleCompo,
}: HeaderSplitEightMainContainerProps) => {
	return (
		<div
			className={`w-full flex items-start gap-6 pb-4 ${ChangeSpaceDocumentApercu(modelGeneral?.space)}`}
		>
			{modelGeneral?.withPhoto && (
				// `relative z-10` : la sidebar (positionnée) ne doit pas recouvrir la photo
				<div
					className="relative z-10 shrink-0"
					style={{ marginLeft: -HEADER_SPLIT_EIGHT_PHOTO_OVERHANG_PX }}
				>
					{photo}
				</div>
			)}
			<div className="min-w-0 flex-1 flex flex-col justify-center">
				<HeaderTitleFont>
					<div className="w-full">{firstNameCompo}</div>
					<div
						className="w-full uppercase [&_input]:uppercase"
						style={{ marginTop: HEADER_SPLIT_EIGHT_NAME_GAP_PX }}
					>
						{lastNameCompo}
					</div>
				</HeaderTitleFont>
				<HeaderSubTitleFont>
					<div className="w-full mt-1 uppercase [&_input]:uppercase [&_textarea]:uppercase">
						{subTitleCompo}
					</div>
				</HeaderSubTitleFont>
			</div>
		</div>
	);
};
