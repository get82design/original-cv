import type { JSX } from "react";
import { ChangeSpaceDocumentApercu } from "@/features/cv-editor/utils/utilsCv/marge";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";
import { HeaderSubTitleFont, HeaderTitleFont } from "../utils/roleFont";

interface HeaderTopOneContainerProps {
	modelGeneral: TemplateLayout;
	photo: JSX.Element;
	titleCompo: JSX.Element;
	subTitleCompo: JSX.Element;
	/** Description saisie dans le header (fixe, hors sections) ; absente = pas de description ici. */
	descriptionCompo?: JSX.Element | undefined;
	locationCompo: JSX.Element;
	emailCompo: JSX.Element;
	phoneCompo: JSX.Element;
	birthDateCompo: JSX.Element;
	drivingLicenseCompo: JSX.Element;
}

/**
 * Header `top` pleine largeur : photo, nom, intitulé et (option) description en haut ; puis une
 * rangée de contacts sur toute la largeur — adresse, e-mail, téléphone, âge et permis sur la même ligne.
 * `photoSide: "right"` met la photo à droite (le texte reste aligné à gauche).
 * Un contact vide (masqué à l'impression) disparaît de la rangée, les autres se répartissent la largeur.
 */
export const HeaderTopOneContainer = ({
	modelGeneral,
	photo,
	titleCompo,
	subTitleCompo,
	descriptionCompo,
	locationCompo,
	emailCompo,
	phoneCompo,
	birthDateCompo,
	drivingLicenseCompo,
}: HeaderTopOneContainerProps) => {
	return (
		<div
			className={`w-full flex flex-col gap-3 pb-2 ${ChangeSpaceDocumentApercu(modelGeneral?.space)}`}
		>
			<div
				className={`w-full flex items-start gap-5 ${
					modelGeneral?.photoSide === "right" ? "flex-row-reverse" : ""
				}`}
			>
				{modelGeneral?.withPhoto && <div className="shrink-0">{photo}</div>}
				<div className="min-w-0 flex-1 flex flex-col gap-1">
					<HeaderTitleFont>
						<div className="w-full">{titleCompo}</div>
					</HeaderTitleFont>
					<HeaderSubTitleFont>
						<div className="w-full">{subTitleCompo}</div>
					</HeaderSubTitleFont>
					{descriptionCompo && <div className="w-full mt-1">{descriptionCompo}</div>}
				</div>
			</div>
			<div
				className="w-full flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2"
				style={{
					borderTop: "1px solid var(--gray-300)",
					borderBottom: "1px solid var(--gray-300)",
				}}
			>
				<div className="min-w-0">{locationCompo}</div>
				<div className="min-w-0">{emailCompo}</div>
				<div className="min-w-0">{phoneCompo}</div>
				<div className="min-w-0">{birthDateCompo}</div>
				<div className="min-w-0">{drivingLicenseCompo}</div>
			</div>
		</div>
	);
};
