import { berlinTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/** Berlin : vitrine HeaderSplitOne — photo + contacts en sidebar, nom/intitulé en colonne 1. */
export const berlin = defineTemplate({
	name: "Berlin",
	slug: "berlin-line-x",
	tokens: berlinTokens,
	primaryColor: { name: "teal", primary: "-600" },
	sectionHeader: "HeaderSplitOne",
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
			shadeBgColor: "-100",
			fg: "black",
		},
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
		},
	},
	modules: {
		// main (colonne 1)
		philosophy: { title: "Philosophie", isActive: true, order: 1, column: 1 },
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
			columns: 2,
		},
		project: { isActive: true, order: 6, column: 1 },
		// sidebar (colonne 0)
		language: {
			design: "bars",
			isActive: true,
			order: 1,
			column: 0,
			columns: 1,
		},
		tag: {
			title: "Skills",
			design: "border",
			isActive: true,
			order: 2,
			column: 0,
		},
		socialMedia: {
			title: "Réseaux",
			isActive: true,
			order: 4,
			column: 0,
			columns: 1,
		},
		passion: { title: "Passions", isActive: true, order: 5, column: 0, columns: 1 },
		volunteering: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		prize: { isActive: false, column: 0, columns: 1 },
		expertise: { isActive: false, column: 0, columns: 1 },
	},
});
