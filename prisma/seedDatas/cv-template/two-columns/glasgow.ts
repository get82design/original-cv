import { glasgowTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/** Glasgow : HeaderSidebarTwo comme Brussels, col 0 fond sombre (style Hamburg). */
export const glasgow = defineTemplate({
	name: "Glasgow",
	slug: "glasgow-line-dark-x",
	tokens: glasgowTokens,
	primaryColor: { name: "teal", primary: "-700" },
	sectionHeader: "HeaderSidebarTwo",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "sidebar",
		withPhoto: true,
		stylePhoto: "circle",
		sidebarTheme: { bgColor: "gray", shadeBgColor: "-700", fg: "white" },
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
		},
	},
	modules: {
		description: { title: "Présentation", isActive: true, order: 1, column: 1 },
		experience: { title: "Expériences", isActive: true, order: 2, column: 1 },
		education: {
			title: "Formations",
			isActive: true,
			order: 3,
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
		project: { title: "Projets", isActive: true, order: 4, column: 1 },
		language: {
			design: "stars",
			isActive: true,
			order: 1,
			column: 0,
			columns: 1,
		},
		tag: {
			title: "Skills",
			design: "tag",
			isActive: true,
			order: 2,
			column: 0,
		},
		socialMedia: { isActive: false, column: 0, columns: 1 },
		passion: { title: "Passions", isActive: true, order: 4, column: 0, columns: 1 },
		volunteering: { isActive: false, column: 1 },
		philosophy: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		prize: { isActive: false, column: 0, columns: 1 },
		expertise: { isActive: false, column: 0, columns: 1 },
	},
});
