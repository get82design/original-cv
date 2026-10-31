import { useCreateCvContext } from "../context/CreateCvContext";
import { ModifSelectInput } from "./ModifSelectInput";

/** Hauteur de la barre « Télécharger » fixe (px) : le panneau se cale juste au-dessus. */
export const CV_MOBILE_ACTION_BAR_HEIGHT = 68;

/**
 * Mobile (< md) : panneau de modification de la sélection, sous le CV.
 * - barre d'outils de la section et de l'élément sélectionnés (téléportées ici : flèches, options…) ;
 * - mise en forme du champ sélectionné.
 * Collé en bas de l’écran tant que le CV est visible, puis dans le flux à la fin de la feuille.
 * Remplace l’OverlayPanel au champ et la barre d'outils flottante, trop petits sur mobile.
 */
export function CvMobileModifPanel() {
	const { selectModifInput, sectionSelected, setMobileSectionSlot, setMobileItemSlot } =
		useCreateCvContext();
	if (selectModifInput === "" && sectionSelected === "") return null;

	return (
		<div
			className="cv-mobile-modif-panel sticky z-30 flex w-full flex-col gap-2 rounded-xl border border-gray-100 bg-white p-3 shadow-md dark:border-gray-800 dark:bg-black"
			style={{ bottom: CV_MOBILE_ACTION_BAR_HEIGHT + 8 }}
		>
			<div ref={setMobileSectionSlot} className="empty:hidden" />
			<div ref={setMobileItemSlot} className="empty:hidden" />
			{selectModifInput !== "" ? <ModifSelectInput compact /> : null}
		</div>
	);
}
