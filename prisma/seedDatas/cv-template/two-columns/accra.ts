import { accraTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Accra (premium) : HeaderSplitSeven — panneau de sidebar beige à coin haut-droit arrondi en arche
 * (décor `svgShape` « arch-panel », il remplace le fond de colonne), photo ronde et contacts empilés
 * au centre de la sidebar ; nom en deux lignes dans la police display Poiret One, avec des étoiles ;
 * fin trait vertical dans la grande colonne ; compétences en pastilles. Inspiré du modèle 2.
 * Écarts avec le modèle : les titres et listes de la sidebar restent alignés à gauche, et les titres
 * de section n'ont pas d'étoile sur le trait vertical (pas de timeline pour l'instant).
 */
export const accra = defineTemplate({
	name: "Accra",
	slug: "accra-arch",
	tokens: accraTokens,
	primaryColor: { name: "taupe", primary: "-600" },
	sectionHeader: "HeaderSplitSeven",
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
		decor: [
			{
				// panneau beige de la sidebar : largeur = celle de la colonne (3/8 de 940 px)
				kind: "svgShape",
				shape: "arch-panel",
				zone: "sidebar",
				pages: "all",
				anchor: "top-left",
				color: "primaryColor",
				shade: "-200",
				size: 338,
				opacity: 1,
			},
			{
				// fin trait vertical dans l'écart entre la sidebar et la grande colonne
				kind: "columnRule",
				zone: "main",
				pages: "all",
				anchor: "left",
				color: "gray",
				shade: "-800",
				size: 1,
				opacity: 1,
				offset: -12,
			},
		],
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "capitalize",
		},
		typography: {
			fontFamily: "openSans",
			roles: {
				body: "openSans",
				headerTitle: "poiretOne",
				headerSubTitle: "openSans",
				sectionTitle: "poiretOne",
			},
		},
	},
	modules: {
		// grande colonne (colonne 1)
		description: { title: "Profil", isActive: false, order: 1, column: 1 },
		experience: { title: "Expériences", isActive: true, order: 1, column: 1 },
		education: {
			title: "Formations",
			isActive: true,
			order: 2,
			column: 1,
			columns: 1,
		},
		certification: {
			title: "Certifications",
			isActive: true,
			order: 3,
			column: 1,
		},
		strength: {
			title: "Atouts",
			isActive: true,
			order: 4,
			column: 1,
			columns: 1,
		},
		project: { isActive: false, column: 1 },
		volunteering: { isActive: false, column: 1 },
		philosophy: { isActive: false, column: 1 },
		formation: { isActive: false, column: 1 },
		achievement: { isActive: false, column: 1 },
		publication: { isActive: false, column: 1 },
		// sidebar (colonne 0)
		language: {
			title: "Langues",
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
			title: "Loisirs",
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
