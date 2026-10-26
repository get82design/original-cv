import { quitoTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Quito (premium) : HeaderSplitSix — sidebar bleu clair avec les coordonnées en haut, prénom léger et
 * nom gras traversé à moitié par un trait de la couleur du CV (nuance de la sidebar), intitulé espacé, photo à droite. Titres de
 * section en capitales serif aérées (`letterSpacing: "wide"`). Inspiré du modèle 6.
 */
export const quito = defineTemplate({
	name: "Quito",
	slug: "quito-split-serif",
	tokens: quitoTokens,
	primaryColor: { name: "blue", primary: "-900" },
	sectionHeader: "HeaderSplitSix",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "split",
		withPhoto: true,
		stylePhoto: "circle",
		marge: "sm",
		space: "sm",
		sidebarTheme: {
			bgColor: "primaryColor",
			shadeBgColor: "-200",
			fg: "black",
		},
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
			letterSpacing: "wide",
		},
		typography: {
			fontFamily: "inter",
			roles: {
				body: "inter",
				headerTitle: "playfair",
				headerSubTitle: "playfair",
				sectionTitle: "playfair",
			},
		},
	},
	modules: {
		// grande colonne (colonne 1)
		description: { title: "Profil", isActive: true, order: 1, column: 1 },
		education: {
			title: "Formation",
			isActive: true,
			order: 2,
			column: 1,
			columns: 1,
		},
		experience: { title: "Expériences professionnelles", isActive: true, order: 3, column: 1 },
		strength: { title: "Atouts", isActive: true, order: 4, column: 1, columns: 1 },
		project: { title: "Projets", isActive: true, order: 5, column: 1 },
		volunteering: { isActive: false, column: 1 },
		philosophy: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		// sidebar (colonne 0)
		tag: {
			title: "Compétences",
			design: "tag",
			isActive: true,
			order: 1,
			column: 0,
		},
		language: {
			title: "Langues",
			design: "dots",
			isActive: true,
			order: 2,
			column: 0,
			columns: 1,
		},
		expertise: {
			title: "Expertises",
			design: "dots",
			isActive: true,
			order: 3,
			column: 0,
			columns: 1,
		},
		passion: {
			title: "Intérêts",
			isActive: true,
			order: 4,
			column: 0,
			columns: 1,
		},
		socialMedia: { isActive: false, column: 0, columns: 1 },
		prize: { isActive: false, column: 0, columns: 1 },
	},
});
