import type { JSX } from "react";
import { GetPrimaryColor } from "@/features/cv-editor/utils/utilsCv/color";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";
import { HeaderSubTitleFont, HeaderTitleFont } from "../utils/roleFont";

/**
 * Géométrie du header (en px, mesurée depuis le coin haut de la colonne, marge de page comprise —
 * les conteneurs annulent le padding de colonne avec `--page-pad` pour partir de ce coin).
 */
export const HEADER_SPLIT_NINE = {
	/** Diamètre de la photo, bordure comprise. */
	photoSize: 240,
	photoLeft: 88,
	photoTop: 64,
	/** Bandeau de couleur : haut et épaisseur. */
	bandTop: 124,
	bandHeight: 123,
	/** Début du nom, à droite de la photo. */
	nameLeft: 358,
	/** Écart entre la grande colonne et la sidebar (`gap-6`). */
	columnGap: 24,
	/** Part du bandeau de la sidebar que le nom peut recouvrir en débordant de la grande colonne. */
	nameOverflow: 150,
} as const;

const { photoSize, photoLeft, photoTop, bandTop, bandHeight, nameLeft, columnGap, nameOverflow } =
	HEADER_SPLIT_NINE;

/** Hauteur du header de la grande colonne (bas de la photo + un peu d'air). */
export const HEADER_SPLIT_NINE_MAIN_HEIGHT = photoTop + photoSize + 8;

/** Hauteur du header de la sidebar (espace au-dessus du bandeau + bandeau). */
export const HEADER_SPLIT_NINE_SIDEBAR_HEIGHT = bandTop + bandHeight;

/** Annule le padding de la colonne : le conteneur démarre au coin de la colonne. */
const BLEED_TOP_LEFT = "calc(-1 * var(--page-pad))";

interface HeaderSplitNineSidebarContainerProps {
	modelGeneral: TemplateLayout;
	/** Coordonnées déjà en JSX (icônes comprises). */
	contacts: JSX.Element[];
	/** Titre encadré au-dessus des coordonnées. */
	contactTitle?: string;
}

/**
 * Slot sidebar de HeaderSplitNine : le fond de la sidebar continue au-dessus du bandeau, puis le bandeau de couleur (il prolonge
 * celui de la grande colonne, jusqu'au bord de la page), puis les coordonnées sous un titre encadré.
 * Aucun bloc ne recouvre le fond de la colonne : le nom, qui déborde de la grande colonne sur la sidebar, reste lisible.
 */
export const HeaderSplitNineSidebarContainer = ({
	contacts,
	contactTitle = "Contact",
}: HeaderSplitNineSidebarContainerProps) => {
	const primaryColor = GetPrimaryColor();
	const accent = `var(--${primaryColor})`;

	return (
		<div className="w-full">
			<div
				className="relative"
				style={{
					margin: `${BLEED_TOP_LEFT} calc(-1 * var(--page-pad)) 0 ${BLEED_TOP_LEFT}`,
					height: HEADER_SPLIT_NINE_SIDEBAR_HEIGHT,
				}}
			>
				<div
					aria-hidden
					className="absolute inset-x-0"
					style={{ top: bandTop, height: bandHeight, backgroundColor: accent }}
				/>
			</div>
			<div
				className="flex flex-col gap-3 pt-5 pb-4 [&_svg]:!text-[var(--cv-accent)]"
				style={{ ["--cv-accent" as string]: accent }}
			>
				<div
					className="w-full py-2 text-center text-sm font-semibold uppercase tracking-[0.18em]"
					style={{ border: `2px solid ${accent}`, color: "#ffffff" }}
				>
					{contactTitle}
				</div>
				<div className="flex flex-col gap-2">{contacts}</div>
			</div>
		</div>
	);
};

interface HeaderSplitNineMainContainerProps {
	modelGeneral: TemplateLayout;
	photo: JSX.Element;
	titleCompo: JSX.Element;
	subTitleCompo: JSX.Element;
}

/**
 * Slot colonne principale de HeaderSplitNine : le bandeau de couleur part du centre de la photo et
 * traverse la grande colonne jusqu'à la sidebar (où le slot de la sidebar le prolonge) ; le nom et
 * l'intitulé, en blanc, sont dans le bandeau, à droite de la photo, qui chevauche le bandeau.
 */
export const HeaderSplitNineMainContainer = ({
	modelGeneral,
	photo,
	titleCompo,
	subTitleCompo,
}: HeaderSplitNineMainContainerProps) => {
	const primaryColor = GetPrimaryColor();
	const photoCenter = photoLeft + photoSize / 2;

	return (
		<div
			className="relative"
			style={{
				margin: `${BLEED_TOP_LEFT} 0 0 ${BLEED_TOP_LEFT}`,
				width: "calc(100% + var(--page-pad))",
				height: HEADER_SPLIT_NINE_MAIN_HEIGHT,
			}}
		>
			<div
				aria-hidden
				className="absolute"
				style={{
					left: photoCenter,
					top: bandTop,
					height: bandHeight,
					width: `calc(100% + ${columnGap}px - ${photoCenter}px)`,
					backgroundColor: `var(--${primaryColor})`,
				}}
			/>
			{/* `z-10` : la sidebar (positionnée) ne doit pas recouvrir le nom qui déborde sur son bandeau */}
			<div
				className="absolute z-10 flex flex-col justify-center text-white"
				style={{
					left: nameLeft,
					top: bandTop,
					height: bandHeight,
					width: `calc(100% + ${columnGap + nameOverflow}px - ${nameLeft}px)`,
				}}
			>
				<HeaderTitleFont>
					<div className="w-full uppercase [&_input]:uppercase">{titleCompo}</div>
				</HeaderTitleFont>
				<HeaderSubTitleFont>
					<div className="w-full uppercase [&_input]:uppercase [&_textarea]:uppercase">
						{subTitleCompo}
					</div>
				</HeaderSubTitleFont>
			</div>
			{modelGeneral?.withPhoto && (
				<div className="absolute z-20" style={{ left: photoLeft, top: photoTop }}>
					{photo}
				</div>
			)}
		</div>
	);
};
