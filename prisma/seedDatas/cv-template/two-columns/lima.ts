import { limaTokens } from "../../themeTokens";
import { defineTemplate } from "../_shared/defineTemplate";
import { sharedLayout } from "../_shared/layouts";

/**
 * Lima (premium) : HeaderTopOne (photo à droite) + TwoColumnSideBar avec colonne étroite à droite,
 * fond de page en vagues claires (décors `svgShape`, couleurs dérivées de celle du CV) : la même vague
 * dans le coin haut-droit et dans le coin bas-gauche, sur toutes les pages. Inspiré du modèle 12.
 * Écart avec le modèle : « Profil professionnel » est en tête de la grande colonne (la colonne
 * étroite n'accepte pas les sections de texte libre).
 */
export const lima = defineTemplate({
	name: "Lima",
	slug: "lima-waves",
	tokens: limaTokens,
	primaryColor: { name: "blue", primary: "-800" },
	sectionHeader: "HeaderTopOne",
	pageLayout: "TwoColumnSideBar",
	variant: 1,
	layout: {
		...sharedLayout,
		columns: 2,
		lockPhotoSide: true,
		photoSide: "right",
		contactsStyle: "labeled",
		headerPlacement: "top",
		sidebarSide: "right",
		withPhoto: true,
		stylePhoto: "circle",
		marge: "sm",
		space: "sm",
		decor: [
			{
				// vague dans le coin haut-droit (forme dessinée pour ce coin), très claire
				kind: "svgShape",
				shape: "wave-duo",
				zone: "page",
				pages: "all",
				anchor: "top-right",
				color: "primaryColor",
				shade: "-100",
				size: 420,
				opacity: 1,
			},
			{
				// vague dans le coin bas-gauche (la forme est dessinée pour le haut-droit : symétrie)
				kind: "svgShape",
				shape: "wave-duo",
				zone: "page",
				pages: "all",
				anchor: "bottom-left",
				color: "primaryColor",
				shade: "-100",
				size: 420,
				opacity: 1,
			},
		],
		listStyle: "none",
		titleSection: {
			...sharedLayout.titleSection,
			textTransform: "uppercase",
			withLigneDessous: true,
			lineWeight: "md",
		},
	},
	modules: {
		// grande colonne (colonne 1)
		description: { title: "Profil professionnel", isActive: true, order: 1, column: 1 },
		experience: { title: "Expérience professionnelle", isActive: true, order: 2, column: 1 },
		education: {
			title: "Formation",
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
		// colonne étroite (colonne 0, à droite)
		tag: {
			title: "Compétences",
			design: "none",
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
			title: "Centres d'intérêt",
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
