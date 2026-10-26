import type { JSX } from "react";
import { ChangeSpaceDocumentApercu } from "@/features/cv-editor/utils/utilsCv/marge";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";
import { HeaderSubTitleFont, HeaderTitleFont } from "../utils/roleFont";

/** Rapprochement de la 2e ligne du nom vers la 1re (marge négative, comme HeaderSplitSix). */
export const HEADER_SPLIT_SEVEN_NAME_GAP_PX = -10;

/** Étoile à quatre branches (ornement du nom). Couleur = celle du texte. */
export const StarOrnament = ({ size }: { size: number }) => (
	<svg
		aria-hidden="true"
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="currentColor"
		data-cv-star
	>
		<path d="M12 0C13 7 17 11 24 12C17 13 13 17 12 24C11 17 7 13 0 12C7 11 11 7 12 0Z" />
	</svg>
);

interface HeaderSplitSevenSidebarContainerProps {
	modelGeneral: TemplateLayout;
	photo: JSX.Element;
	/** Contacts déjà mis en cellules (icône au-dessus de la valeur, centrés). */
	contacts: JSX.Element[];
}

/** Slot sidebar de HeaderSplitSeven : photo centrée, puis les contacts empilés et centrés. */
export const HeaderSplitSevenSidebarContainer = ({
	modelGeneral,
	photo,
	contacts,
}: HeaderSplitSevenSidebarContainerProps) => {
	return (
		<div
			className={`w-full flex flex-col items-center gap-6 pb-4 ${ChangeSpaceDocumentApercu(
				modelGeneral?.space,
			)}`}
		>
			{modelGeneral?.withPhoto && photo}
			<div className="w-full flex flex-col items-center gap-4">{contacts}</div>
		</div>
	);
};

interface HeaderSplitSevenMainContainerProps {
	modelGeneral: TemplateLayout;
	firstNameCompo: JSX.Element;
	lastNameCompo: JSX.Element;
	subTitleCompo: JSX.Element;
}

/**
 * Slot colonne principale de HeaderSplitSeven : prénom et nom sur deux lignes (police display du rôle
 * « titre »), une étoile à droite de chaque ligne, puis l'intitulé en police normale.
 */
export const HeaderSplitSevenMainContainer = ({
	modelGeneral,
	firstNameCompo,
	lastNameCompo,
	subTitleCompo,
}: HeaderSplitSevenMainContainerProps) => {
	return (
		<div className={`w-full flex flex-col pb-4 ${ChangeSpaceDocumentApercu(modelGeneral?.space)}`}>
			<HeaderTitleFont>
				<div className="w-full flex items-start justify-between gap-2">
					<div className="min-w-0 flex-1">{firstNameCompo}</div>
					<span className="shrink-0" style={{ marginTop: 6 }}>
						<StarOrnament size={22} />
					</span>
				</div>
				<div
					className="w-full flex items-start justify-between gap-2"
					style={{ marginTop: HEADER_SPLIT_SEVEN_NAME_GAP_PX }}
				>
					<div className="min-w-0 flex-1">{lastNameCompo}</div>
					<span className="shrink-0" style={{ marginTop: 18 }}>
						<StarOrnament size={14} />
					</span>
				</div>
			</HeaderTitleFont>
			<HeaderSubTitleFont>
				<div className="w-full mt-2">{subTitleCompo}</div>
			</HeaderSubTitleFont>
		</div>
	);
};
