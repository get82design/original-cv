/** Illustration d'un tip — assets dans `public/tips/`. `srcDark` optionnel si la capture jure en dark. */
export interface CvTipMedia {
	src: string;
	srcDark?: string;
	/** Disposition dans la carte : sous le texte (défaut), à côté du texte, ou centrée. */
	layout?: "stack" | "side" | "center";
	alt: string;
	/** Dimensions réelles de l'asset (next/image) — évite le saut de mise en page. */
	width: number;
	height: number;
}

export interface CvTip {
	/** Identifiant stable : clé de rendu, cible d'ouverture directe, suivi « déjà lu ». */
	id: string;
	title: string;
	text: string;
	media?: CvTipMedia;
}

export interface CvTipGroup {
	id: string;
	title: string;
	icon: string;
	tips: CvTip[];
}

/**
 * Les tarifs IA sont en base (`AiFeaturePrice`, modifiables en admin) : aucun montant ici,
 * seulement « consomme des crédits ».
 */
export const CV_TIP_GROUPS: CvTipGroup[] = [
	{
		id: "contenu",
		title: "Contenu",
		icon: "pi pi-pencil",
		tips: [
			{
				id: "accroche-ciblee",
				title: "Une phrase d’accroche ciblée",
				text: "3 lignes max : votre métier, vos années d’expérience et ce que vous cherchez. Adaptez-la à chaque candidature.",
			},
			{
				id: "resultats-chiffres",
				title: "Des résultats, pas des tâches",
				text: "Préférez « augmenté les ventes de 20 % » à « responsable des ventes ». Les chiffres rassurent le recruteur.",
			},
			{
				id: "mots-cles-annonce",
				title: "Les mots-clés de l’annonce",
				text: "Reprenez le vocabulaire de l’offre : beaucoup de CV sont filtrés automatiquement avant lecture humaine.",
			},
		],
	},
	{
		id: "mise-en-page",
		title: "Mise en page",
		icon: "pi pi-table",
		tips: [
			{
				id: "une-ou-deux-pages",
				title: "1 page si possible, 2 maximum",
				text: "Le dock de droite permet de désactiver une section ou de réduire les espacements pour tenir sur une page.",
			},
			{
				id: "reorganiser-dnd",
				title: "Réorganisez par glisser-déposer",
				text: "Placez en haut les sections qui vous vendent le mieux : expériences si vous en avez, formation si vous débutez.",
			},
			{
				id: "annuler-ctrl-z",
				title: "Annuler sans rien perdre",
				text: "Ctrl+Z annule la dernière modification de structure, Ctrl+Y la rétablit. Vous pouvez tester librement.",
			},
		],
	},
	{
		id: "prise-en-main",
		title: "Prendre en main l’éditeur",
		icon: "pi pi-sliders-h",
		tips: [
			{
				id: "importer-pdf",
				title: "Importer un CV existant (PDF)",
				text: "À la création d’un CV, choisissez « Importer un CV (PDF) » : l’IA remplit les sections pour vous et vous relisez le résultat avant de l’appliquer. Compte requis ; sans crédits, mais le nombre d’imports est limité.",
			},
			{
				id: "bouton-plus",
				title: "Le bouton + en haut à droite",
				text: "Il ouvre l’assistant IA, la fiche métier, ces tips et vos données de profil (si vous avez un compte). Les flèches à sa gauche annulent et rétablissent.",
				media: {
					src: "/tips/bouton-plus.png",
					srcDark: "/tips/bouton-plus-dark.png",
					layout: "side",
					alt: "Le bouton + déployé en haut à droite : assistant IA, QR code, fiche métier et tips, avec les flèches annuler et rétablir à sa gauche.",
					width: 820,
					height: 545,
				},
			},
			{
				id: "clic-element",
				title: "Cliquez sur un élément pour le régler",
				text: "Cliquez sur un titre ou un élément du CV : ses réglages (taille, graisse, couleur, alignement) apparaissent dans le dock de droite.",
				media: {
					src: "/tips/clic-element.png",
					srcDark: "/tips/clic-element-dark.png",
					layout: "center",
					alt: "Un titre de section sélectionné dans le CV : ses réglages apparaissent dans le dock de droite.",
					width: 1200,
					height: 419,
				},
			},
			{
				id: "sync-reglages",
				title: "Sync : un réglage pour tous",
				text: "Activez Sync pour appliquer un réglage à tous les titres de section, ou à tous les éléments du même type dans la section (toutes les dates, par exemple). Idéal pour rester uniforme.",
				media: {
					src: "/tips/sync-reglages.png",
					srcDark: "/tips/sync-reglages-dark.png",
					layout: "side",
					alt: "Le panneau de réglages d’un titre avec l’interrupteur Sync activé, en haut à droite.",
					width: 820,
					height: 545,
				},
			},
			{
				id: "ajouter-section",
				title: "Ajouter ou réactiver une section",
				text: "Dans le dock, onglet Sections, ajoutez ou réactivez une section en un clic. Le contenu déjà saisi est conservé.",
			},
			{
				id: "changer-modele",
				title: "Changer de modèle à tout moment",
				text: "Onglet Modèles du dock : votre contenu suit, vous ne perdez rien. Essayez plusieurs rendus avant de choisir.",
			},
		],
	},
	{
		id: "ia",
		title: "Assistant IA",
		icon: "pi pi-sparkles",
		tips: [
			{
				id: "ia-relire-cv",
				title: "Faites relire tout le CV",
				text: "L’IA relit l’ensemble et signale ce qui manque ou peut être renforcé. Compte requis ; l’action consomme des crédits.",
			},
			{
				id: "ia-reecrire-section",
				title: "Réécrivez une section",
				text: "Choisissez une section, comparez la proposition à votre texte et appliquez-la seulement si elle vous convient. Compte requis ; consomme des crédits.",
			},
			{
				id: "ia-match-annonce",
				title: "Comparez votre CV à une annonce",
				text: "Collez une offre : l’IA indique ce qu’il faut mettre en avant pour coller au poste. Compte requis ; consomme des crédits.",
			},
			{
				id: "ia-fiche-metier",
				title: "Consultez la fiche métier",
				text: "La consultation de la fiche métier est gratuite. Seule la comparaison avec votre CV consomme des crédits (compte requis).",
			},
			{
				id: "ia-lettre-motivation",
				title: "Générez une lettre de motivation",
				text: "À partir de votre CV et de l’annonce visée. Compte requis ; consomme des crédits.",
			},
			{
				id: "ia-onglet-dock",
				title: "Retrouvez vos résultats IA",
				text: "Les résultats IA sont conservés : rouvrez-les à tout moment depuis l’onglet IA du dock, qui apparaît dès que vous en avez.",
			},
		],
	},
	{
		id: "telecharger",
		title: "Télécharger",
		icon: "pi pi-download",
		tips: [
			{
				id: "partir-du-profil",
				title: "Partez de votre profil",
				text: "« Données du profil » injecte vos expériences déjà saisies : vous ne retapez rien d’un CV à l’autre.",
			},
			{
				id: "gratuit-ou-payant",
				title: "Gratuit ou payant",
				text: "Gratuit : PDF avec logo, grâce à vos téléchargements offerts. Payant : sans logo, avec vos crédits. Les modèles premium se déverrouillent avant le téléchargement.",
			},
			{
				id: "limite-telechargements",
				title: "3 téléchargements par jour et par CV",
				text: "Si vous retéléchargez moins de 10 minutes après le dernier export, une confirmation vous est demandée pour éviter de gaspiller un crédit.",
			},
			{
				id: "relire-avant-dl",
				title: "Relisez avant de télécharger",
				text: "Vérifiez email et téléphone, puis contrôlez l’aperçu du dialog de téléchargement : c’est ce que le recruteur verra.",
			},
		],
	},
];
