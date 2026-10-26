import { santiagoTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Santiago (premium) : HeaderSplitNine — sidebar sombre à droite, bandeau orange qui traverse la page
 * (grande colonne puis sidebar) avec le nom et l'intitulé en blanc, photo ronde à anneau sombre
 * qui chevauche le bandeau. Titres de section en bandeaux centrés et aérés, bandeau de pied sur toute la
 * largeur de la page. Inspiré du modèle 7.
 * Écarts avec le modèle : titres de la sidebar en bandeaux comme ceux de la grande colonne (pas
 * encadrés) ; entrées d'expérience et de formation sans puces carrées ni colonne de dates.
 */
export const santiago = defineTemplate({
	name: "Santiago",
	slug: "santiago-band",
	tokens: santiagoTokens,
	primaryColor: { name: "orange", primary: "-500" },
	sectionHeader: "HeaderSplitNine",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "split",
		sidebarSide: "right",
		withPhoto: true,
		stylePhoto: "circle",
		photoBorder: { color: "gray", shade: "-800", width: 12 },
		marge: "sm",
		space: "sm",
		sidebarTheme: {
			bgColor: "gray",
			shadeBgColor: "-800",
			fg: "white",
		},
		decor: [
			{
				// bandeau de pied sur toute la largeur de la page, devant le fond de la sidebar
				kind: "footerBand",
				zone: "page",
				pages: "all",
				anchor: "bottom",
				color: "primaryColor",
				size: 22,
				opacity: 1,
			},
		],
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
			letterSpacing: "wide",
			bgColor: "primaryColor",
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
		// grande colonne (colonne 1, à gauche)
		description: { title: "Profil", isActive: false, order: 1, column: 1 },
		education: {
			title: "Formation",
			isActive: true,
			order: 1,
			column: 1,
			columns: 1,
		},
		experience: { title: "Expérience", isActive: true, order: 2, column: 1 },
		strength: { title: "Points forts", isActive: true, order: 3, column: 1, columns: 2 },
		project: { title: "Projets", isActive: true, order: 4, column: 1 },
		volunteering: { isActive: false, column: 1 },
		philosophy: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		// sidebar (colonne 0, à droite)
		language: {
			title: "Compétences",
			design: "bars",
			isActive: true,
			order: 1,
			column: 0,
			columns: 1,
		},
		tag: {
			title: "Atouts",
			design: "tag",
			isActive: true,
			order: 2,
			column: 0,
		},
		socialMedia: {
			title: "Réseaux",
			isActive: true,
			order: 3,
			column: 0,
			columns: 1,
		},
		passion: { title: "Passions", isActive: true, order: 4, column: 0, columns: 1 },
		prize: { isActive: false, column: 0, columns: 1 },
		expertise: { isActive: false, column: 0, columns: 1 },
	},
});
