import { athensTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Athens (premium) : HeaderSplitOne (comme Berlin / Hamburg) — sidebar presque noire, photo en
 * losange bordé d'or, trait d'or le long de la sidebar et bandeau d'or en pied de page.
 * Premier template à utiliser `stylePhoto: "diamond"`, `photoBorder` et le décor `footerBand`.
 */
export const athens = defineTemplate({
	name: "Athens",
	slug: "athens-split-gold",
	tokens: athensTokens,
	primaryColor: { name: "yellow", primary: "-600" },
	sectionHeader: "HeaderSplitOne",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "split",
		withPhoto: true,
		stylePhoto: "diamond",
		photoBorder: { color: "primaryColor", width: 4 },
		marge: "sm",
		space: "sm",
		sidebarTheme: {
			bgColor: "gray",
			shadeBgColor: "-900",
			fg: "white",
		},
		decor: [
			{
				// trait d'or sur le bord droit de la sidebar, toutes les pages
				kind: "columnRule",
				zone: "sidebar",
				pages: "all",
				anchor: "right",
				color: "primaryColor",
				size: 4,
				opacity: 1,
			},
			{
				// bandeau d'or sur toute la largeur de la page, devant le fond de la sidebar
				kind: "footerBand",
				zone: "page",
				pages: "all",
				anchor: "bottom",
				color: "primaryColor",
				size: 14,
				opacity: 1,
			},
		],
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
		},
	},
	modules: {
		// main (colonne 1)
		description: { title: "Présentation", isActive: true, order: 1, column: 1 },
		experience: { title: "Expériences", isActive: true, order: 2, column: 1 },
		education: {
			title: "Formations",
			isActive: true,
			order: 3,
			column: 1,
			columns: 1,
		},
		strength: { title: "Atouts", isActive: true, order: 4, column: 1, columns: 1 },
		project: { isActive: false, column: 1 },
		volunteering: { isActive: false, column: 1 },
		philosophy: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		// sidebar (colonne 0)
		language: {
			design: "bars",
			isActive: true,
			order: 1,
			column: 0,
			columns: 1,
		},
		tag: {
			title: "Compétences",
			design: "tag",
			isActive: true,
			order: 2,
			column: 0,
		},
		passion: {
			title: "Centres d'intérêt",
			isActive: true,
			order: 3,
			column: 0,
			columns: 1,
		},
		socialMedia: { isActive: false, column: 0, columns: 1 },
		prize: { isActive: false, column: 0, columns: 1 },
		expertise: { isActive: false, column: 0, columns: 1 },
	},
});
