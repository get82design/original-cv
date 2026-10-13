import type { JSX } from "react";
import { ColumnFgProvider } from "@/features/cv-editor/component/kit-dnd/shared/ColumnFgContext";
import { GetPrimaryColor } from "@/features/cv-editor/utils/utilsCv/color";
import { ChangePaddingDocument } from "@/features/cv-editor/utils/utilsCv/marge";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";
import { HeaderSubTitleFont, HeaderTitleFont } from "../utils/roleFont";

interface HeaderSidebarThreeContainerProps {
	modelGeneral: TemplateLayout;
	titleCompo: JSX.Element;
	subTitleCompo: JSX.Element;
	emailCompo: JSX.Element;
	phoneCompo: JSX.Element;
	locationCompo: JSX.Element;
	drivingLicenseCompo: JSX.Element;
	photo: JSX.Element;
}

/** Hauteur réservée sous le nom dans le bandeau : la photo en recouvre le bas, le haut reste libre. */
const BAND_BOTTOM = "5rem";
/** Remontée de la photo sur le bandeau (hauteur recouverte = BAND_BOTTOM - ce vide moins le gap). */
const PHOTO_RISE = "4.5rem";
/** Débord du fond de chaque côté (en % de la colonne), masqué : l’arc paraît plus plat sur les bords. */
const BAND_BLEED = "25%";
/** Rayon vertical de l’arrondi du bas du bandeau (bombé vers le bas, comme le modèle). */
const BAND_CURVE = "3rem";

/** Padding de colonne (`ChangePaddingDocument`) en rem : le bandeau le compense pour toucher les bords. */
const COLUMN_PAD_REM: Record<string, string> = {
	"p-8": "2rem",
	"p-12": "3rem",
	"p-16": "4rem",
};

/**
 * Bandeau couleur pleine largeur de colonne (nom en blanc), photo cerclée de blanc qui
 * chevauche son bas, puis intitulé et coordonnées dessous.
 * Le bandeau annule le padding de colonne (marges négatives) : sa taille ne dépend pas de `marge`.
 */
export function HeaderSidebarThreeContainer({
	modelGeneral,
	titleCompo,
	subTitleCompo,
	emailCompo,
	phoneCompo,
	locationCompo,
	drivingLicenseCompo,
	photo,
}: HeaderSidebarThreeContainerProps) {
	const primaryColor = GetPrimaryColor();
	const pad = COLUMN_PAD_REM[ChangePaddingDocument()] ?? "2rem";

	return (
		<div
			className="flex flex-col items-center gap-2"
			style={{ margin: `-${pad} -${pad} 0`, width: `calc(100% + 2 * ${pad})` }}
		>
			{/* le nom reste blanc malgré le fg (noir) de la colonne */}
			<ColumnFgProvider fg="white">
				<div
					// overflow-hidden : coupe le fond élargi aux bords de la colonne
					className="relative w-full flex flex-col items-center overflow-hidden"
					style={{
						color: "white",
						// on retrouve la position du nom d’origine : padding de colonne + 1rem en haut
						padding: `calc(${pad} + 0.5rem) calc(${pad} + 0.75rem) ${
							modelGeneral?.withPhoto ? BAND_BOTTOM : "1rem"
						}`,
					}}
				>
					{/* fond plus large que la colonne : bas bombé, coins arrondis hors cadre */}
					<span
						aria-hidden
						className="absolute"
						style={{
							top: 0,
							bottom: 0,
							left: `-${BAND_BLEED}`,
							right: `-${BAND_BLEED}`,
							backgroundColor: `var(--${primaryColor})`,
							borderRadius: `0 0 50% 50% / 0 0 ${BAND_CURVE} ${BAND_CURVE}`,
						}}
					/>
					<div className="relative">
						<HeaderTitleFont>{titleCompo}</HeaderTitleFont>
					</div>
				</div>
			</ColumnFgProvider>
			{modelGeneral?.withPhoto && (
				<div
					// flex : le champ photo n’est plus en ligne (sinon espace de ligne sous lui = contour plus épais en bas)
					className="relative rounded-full flex"
					style={{
						// au-dessus du bandeau (élément positionné) : sinon le liseré blanc y disparaît
						zIndex: 1,
						marginTop: `calc(-1 * ${PHOTO_RISE})`,
						border: "4px solid white",
						backgroundColor: "white",
					}}
				>
					{photo}
				</div>
			)}
			<div
				className="w-full flex flex-col items-center gap-4"
				style={{ padding: `0 calc(${pad} + 0.5rem)` }}
			>
				<HeaderSubTitleFont>{subTitleCompo}</HeaderSubTitleFont>
				<div className="w-full flex flex-col gap-1">
					{emailCompo}
					{phoneCompo}
					{locationCompo}
					{drivingLicenseCompo}
				</div>
			</div>
		</div>
	);
}
