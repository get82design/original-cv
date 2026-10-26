import type { JSX } from "react";
import { GetPrimaryColor } from "@/features/cv-editor/utils/utilsCv/color";
import { ChangeSpaceDocumentApercu } from "@/features/cv-editor/utils/utilsCv/marge";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";
import { HeaderSubTitleFont, HeaderTitleFont } from "../utils/roleFont";

/** Espace ajouté entre la photo et les contacts : ils passent sous le triangle d'accent de la sidebar. */
export const HEADER_SPLIT_FOUR_CONTACTS_TOP_GAP_PX = 70;

/**
 * Débord du bandeau (et de la barre d'accent) vers la gauche, dans l'écart entre colonnes.
 * Doit valoir l'opposé du `offset` du trait de colonne du template (Rome : `-12`) pour que la barre
 * d'accent tombe sur le trait gris.
 */
export const HEADER_SPLIT_FOUR_BAND_BLEED_PX = 12;

/** Épaisseur du trait de colonne (`size: 3` dans le seed de Rome) et de la barre d'accent. */
const RULE_THICKNESS_PX = 3;
const ACCENT_BAR_WIDTH_PX = 6;

interface HeaderSplitFourSidebarContainerProps {
	modelGeneral: TemplateLayout;
	photo: JSX.Element;
	emailCompo: JSX.Element;
	phoneCompo: JSX.Element;
	locationCompo: JSX.Element;
	drivingLicenseCompo: JSX.Element;
}

/** Slot sidebar de HeaderSplitFour : photo, puis coordonnées plus bas (sous le triangle d'accent). */
export const HeaderSplitFourSidebarContainer = ({
	modelGeneral,
	photo,
	emailCompo,
	phoneCompo,
	locationCompo,
	drivingLicenseCompo,
}: HeaderSplitFourSidebarContainerProps) => {
	return (
		<div
			className={`w-full flex flex-col items-center gap-3 pb-4 ${ChangeSpaceDocumentApercu(
				modelGeneral?.space,
			)}`}
		>
			{modelGeneral?.withPhoto && photo}
			{/* Contacts empilés : le libellé email peut être long, une rangée déborderait */}
			<div
				className="w-full flex flex-col gap-0.5"
				style={{ marginTop: HEADER_SPLIT_FOUR_CONTACTS_TOP_GAP_PX }}
			>
				{emailCompo}
				{phoneCompo}
				{locationCompo}
				{drivingLicenseCompo}
			</div>
		</div>
	);
};

interface HeaderSplitFourMainContainerProps {
	modelGeneral: TemplateLayout;
	titleCompo: JSX.Element;
	subTitleCompo: JSX.Element;
}

/**
 * Slot colonne principale de HeaderSplitFour : nom + intitulé dans un bandeau gris clair qui
 * déborde à gauche jusqu'au trait de colonne, barre d'accent de la couleur principale posée dessus.
 *
 * Empilement : fond du bandeau (`z-index: -2`) < trait de colonne du décor (`-1`) < barre d'accent
 * et texte. Ça suppose que la colonne principale crée son contexte d'empilement, ce qu'elle fait
 * dès qu'elle porte un décor (le trait) : sans lui, le fond passerait derrière tout.
 */
export const HeaderSplitFourMainContainer = ({
	modelGeneral,
	titleCompo,
	subTitleCompo,
}: HeaderSplitFourMainContainerProps) => {
	const primaryColor = GetPrimaryColor();

	return (
		<div className={`w-full flex flex-col pb-4 ${ChangeSpaceDocumentApercu(modelGeneral?.space)}`}>
			<div
				className="relative flex flex-col gap-1 py-4 pl-6 pr-4"
				style={{ marginLeft: -HEADER_SPLIT_FOUR_BAND_BLEED_PX }}
			>
				<span
					aria-hidden
					className="absolute inset-0"
					style={{ zIndex: -2, backgroundColor: "var(--gray-100)" }}
				/>
				<span
					aria-hidden
					className="absolute top-3 bottom-3"
					style={{
						// centrée sur le trait gris, qui est plus fin
						left: -(ACCENT_BAR_WIDTH_PX - RULE_THICKNESS_PX) / 2,
						width: ACCENT_BAR_WIDTH_PX,
						backgroundColor: `var(--${primaryColor})`,
					}}
				/>
				<HeaderTitleFont>
					<div className="w-full" style={{ textTransform: "uppercase" }}>
						{titleCompo}
					</div>
				</HeaderTitleFont>
				<HeaderSubTitleFont>
					<div className="w-full [&_textarea]:uppercase [&_textarea]:tracking-[0.12em]">
						{subTitleCompo}
					</div>
				</HeaderSubTitleFont>
			</div>
		</div>
	);
};
