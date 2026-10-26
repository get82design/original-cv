import { viennaTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Vienna : preuve de vie `TwoColumnCenter` (2 colonnes 50 % / 50 %).
 * HeaderOne en `top` — pas de fond coloré sur la colonne 0.
 */
export const vienna = defineTemplate({
	name: "Vienna",
	slug: "vienna-line-x",
	tokens: viennaTokens,
	primaryColor: { name: "indigo", primary: "-700" },
	sectionHeader: "HeaderOne",
	pageLayout: "TwoColumnCenter",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "top",
		withPhoto: true,
		stylePhoto: "circle",
		marge: "sm",
		space: "sm",
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
		},
	},
	modules: {
		// main (colonne 1)
		description: { title: "Présentation", isActive: true, order: 1, column: 0 },
		experience: { title: "Expériences", isActive: true, order: 1, column: 1 },
		education: {
			title: "Formations",
			isActive: true,
			order: 2,
			column: 1,
			columns: 1,
		},
		strength: {
			title: "Atouts",
			isActive: true,
			order: 3,
			column: 1,
			columns: 1,
		},
		project: { isActive: false, column: 1 },
		volunteering: { isActive: false, column: 1 },
		philosophy: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		// sidebar (colonne 0) — types sidebar-compatibles
		language: {
			design: "bars",
			isActive: true,
			order: 2,
			column: 0,
			columns: 1,
		},
		tag: {
			title: "Skills",
			design: "border",
			isActive: true,
			order: 3,
			column: 0,
		},
		passion: { title: "Passions", isActive: true, order: 4, column: 0, columns: 1 },
		socialMedia: {
			title: "Réseaux",
			isActive: true,
			order: 5,
			column: 0,
			columns: 1,
		},
		prize: { isActive: false, column: 0, columns: 1 },
		expertise: { isActive: false, column: 0, columns: 1 },
	},
});
