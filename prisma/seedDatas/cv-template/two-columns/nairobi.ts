import { nairobiTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Nairobi (premium) : HeaderTopTwo — carte arrondie de la couleur du CV (nom en capitales, intitulé,
 * trois coordonnées sans icône) que la photo ronde à contour blanc chevauche ; sidebar à gauche posée sur un panneau gris
 * flottant (décor `svgShape` « rounded-panel », coins droits arrondis, à la hauteur du contenu de la sidebar).
 * Compétences en barres de progression. Inspiré du modèle 8.
 * Écart avec le modèle : « Profil » est en tête de la grande colonne (la sidebar n'accepte pas les
 * sections de texte libre).
 */
export const nairobi = defineTemplate({
	name: "Nairobi",
	slug: "nairobi-card",
	tokens: nairobiTokens,
	primaryColor: { name: "orange", primary: "-500" },
	sectionHeader: "HeaderTopTwo",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "top",
		sidebarSide: "left",
		withPhoto: true,
		stylePhoto: "circle",
		photoBorder: { color: "white", width: 6 },
		marge: "sm",
		space: "sm",
		decor: [
			{
				// panneau gris clair flottant derrière la sidebar, sur la première page.
				// `-200` et non `-100` : le thème PrimeReact redéfinit `--gray-100` en #f5f5f5, invisible sur blanc.
				kind: "svgShape",
				shape: "rounded-panel",
				zone: "sidebar",
				pages: "first",
				anchor: "top-left",
				color: "gray",
				shade: "-200",
				size: 338,
				// le contenu de la sidebar ne colle pas au bord haut du panneau
				padTop: 24,
				// le panneau suit la marge de page et la longueur de la sidebar (sinon le contenu déborde)
				fitContent: true,
				opacity: 1,
			},
		],
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "capitalize",
			withLigneDessous: false,
		},
		typography: {
			fontFamily: "openSans",
			roles: {
				body: "openSans",
				headerTitle: "montserrat",
				headerSubTitle: "montserrat",
				sectionTitle: "montserrat",
			},
		},
	},
	modules: {
		// grande colonne (colonne 1)
		description: { title: "Profil", isActive: true, order: 1, column: 1 },
		experience: { title: "Expérience", isActive: true, order: 2, column: 1 },
		education: { title: "Formation", isActive: true, order: 3, column: 1, columns: 1 },
		strength: { isActive: false, column: 1 },
		project: { title: "Projets", isActive: true, order: 4, column: 1 },
		volunteering: { isActive: false, column: 1 },
		philosophy: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		// sidebar (colonne 0, à gauche)
		language: {
			title: "Compétences",
			design: "bars",
			isActive: true,
			order: 1,
			column: 0,
			columns: 1,
		},
		tag: { title: "Atouts", design: "tag", isActive: true, order: 2, column: 0 },
		socialMedia: { title: "Réseaux", isActive: true, order: 3, column: 0, columns: 1 },
		passion: { title: "Passions", isActive: true, order: 4, column: 0, columns: 1 },
		prize: { isActive: false, column: 0, columns: 1 },
		expertise: { isActive: false, column: 0, columns: 1 },
	},
});
