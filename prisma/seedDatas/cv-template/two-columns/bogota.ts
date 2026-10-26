import { bogotaTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Bogota (premium) : HeaderSplitEight — sidebar gris clair avec les coordonnées en haut, photo carrée
 * arrondie à bordure blanche **à cheval sur la jonction** des deux colonnes (elle recouvre un peu la
 * sidebar), nom en deux lignes (prénom puis NOM) en trait léger, intitulé en capitales. Titres de
 * section fins en capitales. Inspiré du modèle 3.
 * Écart avec le modèle : « Profil » est en tête de la grande colonne (la sidebar n'accepte pas les
 * sections de texte libre).
 */
export const bogota = defineTemplate({
	name: "Bogota",
	slug: "bogota-straddle",
	tokens: bogotaTokens,
	primaryColor: { name: "black", primary: "" },
	sectionHeader: "HeaderSplitEight",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "split",
		withPhoto: true,
		stylePhoto: "rounded",
		photoBorder: { color: "white", width: 6 },
		marge: "sm",
		space: "sm",
		sidebarTheme: {
			bgColor: "gray",
			shadeBgColor: "-200",
			fg: "black",
		},
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
		},
		typography: {
			fontFamily: "openSans",
			roles: {
				body: "openSans",
				headerTitle: "raleway",
				headerSubTitle: "raleway",
				sectionTitle: "raleway",
			},
		},
	},
	modules: {
		// grande colonne (colonne 1)
		philosophy: { title: "Philosophie", isActive: true, order: 1, column: 1 },
		description: { title: "Profil", isActive: true, order: 2, column: 1 },
		experience: { title: "Expériences professionnelles", isActive: true, order: 3, column: 1 },
		education: {
			title: "Formation",
			isActive: true,
			order: 4,
			column: 1,
			columns: 1,
		},
		strength: { title: "Atouts", isActive: true, order: 5, column: 1, columns: 1 },
		project: { isActive: false, column: 1 },
		volunteering: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		// sidebar (colonne 0)
		language: {
			title: "Langues",
			design: "bars",
			isActive: true,
			order: 1,
			column: 0,
			columns: 1,
		},
		tag: {
			title: "Compétences",
			design: "border",
			isActive: true,
			order: 2,
			column: 0,
		},
		prize: { title: "Prix", isActive: true, order: 3, column: 0, columns: 1 },
		passion: {
			title: "Centres d'intérêt",
			isActive: true,
			order: 4,
			column: 0,
			columns: 1,
		},
		socialMedia: { title: "Réseaux", isActive: true, order: 5, column: 0, columns: 1 },
		expertise: { isActive: false, column: 0, columns: 1 },
	},
});
