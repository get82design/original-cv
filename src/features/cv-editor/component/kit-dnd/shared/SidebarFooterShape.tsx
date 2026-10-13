/** Hauteur du décor de bas de sidebar — réservée dans la pagination de la colonne. */
export const SIDEBAR_FOOTER_HEIGHT_PX = 96;

/** Débord du fond clair de chaque côté (en % de la colonne), masqué : l’arc paraît plus plat. */
const FOOTER_BLEED = "25%";

interface SidebarFooterShapeProps {
	/** Couleur du fond foncé (valeur CSS, ex. `var(--teal-600)`). */
	color: string;
	/** Couleur de la colonne (valeur CSS), pour creuser l’arc dans le fond foncé. */
	columnBg: string;
}

/**
 * Décor de fin de CV, en bas de la sidebar (dernière page) : fond foncé dont le haut est
 * creusé par un arc de la couleur de la colonne — l’inverse du bandeau du header.
 * À poser dans une colonne `relative` : il colle au bas de la colonne.
 */
export const SidebarFooterShape = ({ color, columnBg }: SidebarFooterShapeProps) => (
	<div
		aria-hidden
		data-cv-sidebar-footer
		className="absolute inset-x-0 bottom-0 overflow-hidden pointer-events-none"
		style={{ height: SIDEBAR_FOOTER_HEIGHT_PX, background: color }}
	>
		<span
			className="absolute"
			style={{
				top: 0,
				height: "62%",
				left: `-${FOOTER_BLEED}`,
				right: `-${FOOTER_BLEED}`,
				background: columnBg,
				borderRadius: "0 0 50% 50% / 0 0 100% 100%",
			}}
		/>
	</div>
);
