import type { JSX } from "react";
import { GetPrimaryColor } from "@/features/cv-editor/utils/utilsCv/color";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";
import { HeaderSubTitleFont, HeaderTitleFont } from "../utils/roleFont";

/** Diamètre de la photo, centrée dans une zone de la largeur de la sidebar. */
export const HEADER_TOP_TWO_PHOTO_SIZE = 150;
/** Largeur de la sidebar (3/8 de la grille de 8 colonnes, écart de 24 px) : `3/8 × W − 15 px`. */
export const HEADER_TOP_TWO_SIDEBAR_WIDTH = "calc(37.5% - 15px)";
/** Écart entre la zone photo et la carte (celui de la grille). */
export const HEADER_TOP_TWO_GAP = 24;
/** Décalage (px) du départ de la carte par rapport au centre de la photo : négatif = à droite du centre (la photo ne la recouvre que sur 30 px). */
export const HEADER_TOP_TWO_CARD_REACH = -45;
/** La carte remonte sous la photo : (largeur de la sidebar / 2) + écart + REACH. */
export const HEADER_TOP_TWO_CARD_PULL = `calc(-1 * ((37.5% - 15px) / 2 + ${HEADER_TOP_TWO_GAP}px + (${HEADER_TOP_TWO_CARD_REACH}px)))`;
/** Espace (px) entre le bord droit de la photo et le début du nom / de l'intitulé. */
export const HEADER_TOP_TWO_TEXT_AFTER_PHOTO = 32;
/**
 * Le nom et l'intitulé démarrent juste après la photo (et non au début de la grande colonne) : la carte
 * commence au centre de la photo moins REACH, d'où rayon + REACH + écart. Les coordonnées, poussées à
 * droite de la carte, ne bougent pas.
 */
export const HEADER_TOP_TWO_CARD_TEXT_START = `${
	HEADER_TOP_TWO_PHOTO_SIZE / 2 + HEADER_TOP_TWO_CARD_REACH + HEADER_TOP_TWO_TEXT_AFTER_PHOTO
}px`;
/** Nuance de la carte : plus claire que la couleur du CV pour que le texte noir reste lisible. */
export const HEADER_TOP_TWO_CARD_SHADE = "-300";

interface HeaderTopTwoContainerProps {
	modelGeneral: TemplateLayout;
	photo: JSX.Element;
	titleCompo: JSX.Element;
	subTitleCompo: JSX.Element;
	/** Coordonnées déjà en JSX, une par ligne, sans icône. */
	contacts: JSX.Element[];
}

/**
 * Header `top` à carte : une grande carte arrondie (couleur du CV atténuée en -300) porte le nom (capitales),
 * l'intitulé et les coordonnées ; la photo ronde est centrée dans une zone de la largeur de la sidebar ; la carte déborde à gauche jusqu'au centre
 * de la photo (qui la chevauche) et le texte reste dans la partie à droite de la zone photo.
 * Sans photo, la carte occupe toute la largeur.
 */
export const HeaderTopTwoContainer = ({
	modelGeneral,
	photo,
	titleCompo,
	subTitleCompo,
	contacts,
}: HeaderTopTwoContainerProps) => {
	const primaryColor = GetPrimaryColor().replace(/-\d+$/, HEADER_TOP_TWO_CARD_SHADE);
	const withPhoto = Boolean(modelGeneral?.withPhoto);

	return (
		<div className="w-full flex items-center pb-2" style={{ gap: HEADER_TOP_TWO_GAP }}>
			{withPhoto && (
				<div
					className="relative z-10 shrink-0 flex justify-center"
					style={{ width: HEADER_TOP_TWO_SIDEBAR_WIDTH }}
				>
					{photo}
				</div>
			)}
			<div
				className={`min-w-0 flex-1 flex items-center justify-between gap-4 rounded-[36px] pr-8 py-6 ${withPhoto ? "" : "pl-8"} text-black`}
				style={{
					backgroundColor: `var(--${primaryColor})`,
					...(withPhoto
						? { marginLeft: HEADER_TOP_TWO_CARD_PULL, paddingLeft: HEADER_TOP_TWO_CARD_TEXT_START }
						: {}),
				}}
			>
				<div className="min-w-0 flex-1 flex flex-col gap-1">
					<HeaderTitleFont>
						<div className="w-full uppercase [&_input]:uppercase">{titleCompo}</div>
					</HeaderTitleFont>
					<HeaderSubTitleFont>
						<div className="w-full">{subTitleCompo}</div>
					</HeaderSubTitleFont>
				</div>
				<div className="shrink-0 flex flex-col gap-1">{contacts}</div>
			</div>
		</div>
	);
};
