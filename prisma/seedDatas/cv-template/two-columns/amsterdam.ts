import { amsterdamTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/** Amsterdam : vitrine HeaderSplitTwo — photo seule en col 0, identité + contacts en colonne 1. */
export const amsterdam = defineTemplate({
	name: "Amsterdam",
	slug: "amsterdam-split-photo-x",
	tokens: amsterdamTokens,
	primaryColor: { name: "cyan", primary: "-700" },
	sectionHeader: "HeaderSplitTwo",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "split",
		// marges et espaces serrés : tout le contenu tient sur la page
		marge: "sm",
		space: "sm",
		withPhoto: true,
		stylePhoto: "circle",
		sidebarTheme: { bgColor: "primaryColor", shadeBgColor: "-100", fg: "black" },
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
		},
	},
	modules: {
		// main (colonne 1)
		stat: { title: "En nombres", isActive: true, order: 1, column: 1 },
		description: { title: "Présentation", isActive: true, order: 2, column: 1 },
		experience: { title: "Expériences", isActive: true, order: 3, column: 1 },
		education: {
			title: "Formations",
			isActive: true,
			order: 4,
			column: 1,
			columns: 1,
		},
		strength: {
			title: "Atouts",
			isActive: true,
			order: 5,
			column: 1,
			columns: 1,
		},
		project: { isActive: false, column: 1 },
		// sidebar (colonne 0)
		language: {
			design: "bars",
			isActive: true,
			order: 1,
			column: 0,
			columns: 1,
		},
		tag: { title: "Skills", design: "border", isActive: true, order: 2, column: 0 },
		socialMedia: { title: "Réseaux", isActive: true, order: 4, column: 0, columns: 1 },
		passion: { title: "Passions", isActive: true, order: 5, column: 0, columns: 1 },
		volunteering: { isActive: false, column: 1 },
		philosophy: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		prize: { isActive: false, column: 0, columns: 1 },
		expertise: { title: "Expertises", isActive: true, order: 3, column: 0, columns: 1 },
	},
});
