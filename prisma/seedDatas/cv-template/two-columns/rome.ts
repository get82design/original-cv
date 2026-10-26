import { romeTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Rome (premium) : HeaderSplitFour — sidebar sombre avec triangle d'accent derrière la photo,
 * bandeau gris pour le nom. Premier template à utiliser `layout.decor` :
 * triangle haut de sidebar (page 1), triangle bas-droite et trait de colonne (toutes les pages).
 */
export const rome = defineTemplate({
	name: "Rome",
	slug: "rome-split-four",
	tokens: romeTokens,
	primaryColor: { name: "amber", primary: "-500" },
	sectionHeader: "HeaderSplitFour",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		headerPlacement: "split",
		withPhoto: true,
		// bulle (cercle au coin bas-gauche cassé) à bordure blanche, posée sur le triangle d'accent
		stylePhoto: "bubble",
		photoBorder: { color: "white", width: 4 },
		marge: "sm",
		space: "sm",
		sidebarTheme: {
			bgColor: "gray",
			shadeBgColor: "-800",
			fg: "white",
		},
		decor: [
			{
				kind: "cornerTriangle",
				zone: "sidebar",
				pages: "first",
				anchor: "top-left",
				color: "primaryColor",
				// 270 px pour la marge « sm » ; grandit avec la marge pour garder la photo au même endroit
				size: 270,
				growWithMargin: true,
				opacity: 1,
			},
			{
				kind: "cornerTriangle",
				zone: "page",
				pages: "all",
				anchor: "bottom-right",
				color: "primaryColor",
				size: 120,
				opacity: 1,
			},
			{
				kind: "columnRule",
				zone: "main",
				pages: "all",
				anchor: "left",
				color: "gray",
				shade: "-300",
				size: 3,
				opacity: 1,
				// dans l'écart entre colonnes ; = -HEADER_SPLIT_FOUR_BAND_BLEED_PX (le bandeau du header y arrive)
				offset: -12,
			},
		],
		typography: {
			fontFamily: "raleway",
			roles: {
				body: "raleway",
				headerTitle: "montserrat",
				headerSubTitle: "raleway",
				sectionTitle: "montserrat",
			},
		},
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
		},
	},
	modules: {
		// main (colonne 1)
		description: { title: "À propos", isActive: true, order: 1, column: 1 },
		experience: { title: "Expériences", isActive: true, order: 2, column: 1 },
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
			design: "border",
			isActive: true,
			order: 2,
			column: 0,
		},
		expertise: {
			title: "Expertises",
			isActive: true,
			order: 3,
			column: 0,
			columns: 1,
		},
		passion: {
			title: "Centres d'intérêt",
			isActive: true,
			order: 4,
			column: 0,
			columns: 1,
		},
		socialMedia: { isActive: false, column: 0, columns: 1 },
		prize: { isActive: false, column: 0, columns: 1 },
	},
});
