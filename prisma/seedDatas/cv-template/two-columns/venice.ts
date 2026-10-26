import { veniceTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Venice (premium) : HeaderTopOne — header pleine largeur avec la description saisie dans le header
 * (fixe, hors glisser-déposer) et une rangée de contacts (adresse, e-mail, téléphone, âge, permis) sur
 * toute la largeur. Grande colonne sans fond, colonne étroite à droite. Inspiré du modèle 11.
 */
export const venice = defineTemplate({
	name: "Venice",
	slug: "venice-top-description",
	tokens: veniceTokens,
	primaryColor: { name: "orange", primary: "-600" },
	sectionHeader: "HeaderTopOne",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "top",
		sidebarSide: "right",
		descriptionInHeader: true,
		contactsStyle: "labeled",
		withPhoto: true,
		stylePhoto: "circle",
		marge: "sm",
		space: "sm",
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "capitalize",
		},
	},
	modules: {
		// main (colonne 1, la grande)
		// description : saisie dans le header ; le module reste là (inactif) pour porter ses réglages de texte
		description: { title: "Présentation", isActive: false, order: 1, column: 1 },
		experience: { title: "Expériences professionnelles", isActive: true, order: 2, column: 1 },
		education: {
			title: "Formations",
			isActive: true,
			order: 3,
			column: 1,
			columns: 1,
		},
		strength: { isActive: false, column: 1 },
		project: { title: "Projets", isActive: true, order: 4, column: 1 },
		volunteering: { isActive: false, column: 1 },
		philosophy: { title: "Philosophie", isActive: true, order: 1, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		// colonne étroite (colonne 0, à droite)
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
		passion: {
			title: "Loisirs",
			isActive: true,
			order: 3,
			column: 0,
			columns: 1,
		},
		socialMedia: { title: "Réseaux", isActive: true, order: 4, column: 0, columns: 1 },
		prize: { isActive: false, column: 0, columns: 1 },
		expertise: { isActive: false, column: 0, columns: 1 },
	},
});
