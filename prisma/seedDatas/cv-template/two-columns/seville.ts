import { sevilleTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/** Seville (premium) : HeaderSidebarThree — bandeau couleur nom/intitulé, photo à cheval, sidebar claire. */
export const seville = defineTemplate({
	name: "Seville",
	slug: "seville-band-x",
	tokens: sevilleTokens,
	primaryColor: { name: "teal", primary: "-600" },
	sectionHeader: "HeaderSidebarThree",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "sidebar",
		sidebarFooter: true,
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
			textTransform: "capitalize",
		},
	},
	modules: {
		description: { title: "Profil", isActive: true, order: 1, column: 1 },
		experience: { title: "Expériences", isActive: true, order: 2, column: 1 },
		education: {
			title: "Formations",
			isActive: true,
			order: 3,
			column: 1,
			columns: 1,
		},
		strength: { isActive: false, column: 1 },
		project: { isActive: false, column: 1 },
		volunteering: { title: "Bénévolat", isActive: true, order: 4, column: 1 },
		philosophy: { isActive: false, column: 1 },
		certification: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		language: {
			design: "dots",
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
		socialMedia: {
			title: "Réseaux",
			isActive: false,
			column: 0,
			columns: 1,
		},
		prize: { isActive: false, column: 0, columns: 1 },
		expertise: { isActive: false, column: 0, columns: 1 },
	},
});
