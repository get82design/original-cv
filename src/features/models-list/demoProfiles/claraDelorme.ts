import type { DemoProfile } from "./types";

/** Clara Delorme — conseillère de vente senior (commerce / expérience client). */
export const claraDelorme: DemoProfile = {
	id: "clara-delorme",
	photo: "/assets/demo-profiles/clara-delorme.jpg",
	header: {
		prenom: "Clara",
		nom: "Delorme",
		subtitle: "Conseillère de Vente Senior & Customer Experience Specialist",
		email: "clara.delorme@example.com",
		phone: "06 39 98 12 34",
		location: "Paris, France",
	},
	description:
		"Professionnelle du retail passionnée par la culture de marque et la psychologie du consommateur. Spécialiste de la vente conseil à forte valeur ajoutée, j’associe une excellente maîtrise des outils phygitaux (CRM, caisse mobile, e-réservation) à un sens aigu du merchandising visuel. Je recherche un poste de responsable d’équipe ou de conseillère référente dans une maison exigeante, où l’expérience client est au cœur de la stratégie.",
	philosophy: {
		citation:
			"Vendre ne consiste pas à pousser un produit, mais à orchestrer une rencontre mémorable. Chaque personne qui franchit le seuil doit vivre une parenthèse chaleureuse, fluide et personnalisée. La fidélité ne s’exige pas, elle se mérite par l’écoute active et la sincérité du conseil.",
	},
	experience: [
		{
			title: "Senior Sales Assistant & Référente Expérience Client",
			company: "Boutique L’Élégance",
			location: "Paris 8e",
			start: "2023-01",
			end: "2025-06",
			missions: [
				"Accueil, diagnostic des besoins et vente-conseil auprès d’une clientèle locale et internationale.",
				"Suivi du cycle complet : encaissement, détaxe, retours omnicanaux, commandes click & collect.",
				"Merchandising vitrine hebdomadaire selon les codes de la marque.",
				"Mentorat de 4 nouveaux collaborateurs (onboarding, argumentation de vente).",
				"+18 % de ventes incitatives en 2024 ; 98 % de satisfaction aux audits Client Mystère.",
			],
		},
		{
			title: "Vendeuse polyvalente & hôtesse de caisse",
			company: "Retail Fast-Fashion",
			location: "Lyon",
			start: "2021-09",
			end: "2023-01",
			missions: [
				"Gestion autonome de la caisse en périodes de soldes et de fêtes.",
				"Réassort continu, étiquetage, antivol et contrôle des stocks en réserve.",
				"Traitement des livraisons matinales et tenue irréprochable du magasin.",
			],
		},
		{
			title: "Conseillère de vente en alternance",
			company: "Galerie des Créateurs",
			location: "Lyon",
			start: "2019-09",
			end: "2021-06",
			missions: [
				"Conseil et vente de pièces de créateurs indépendants.",
				"Mise en scène des vitrines et animation d’événements en boutique.",
			],
		},
	],
	education: [
		{
			title: "BTS Négociation et Digitalisation de la Relation Client (NDRC)",
			school: "Lycée des Métiers du Commerce",
			degree: "BTS",
			city: "Lyon",
			start: "2019-09",
			end: "2021-06",
		},
		{
			title: "Baccalauréat STMG, option Mercatique",
			school: "Lycée général et technologique",
			degree: "Baccalauréat",
			city: "Lyon",
			start: "2016-09",
			end: "2019-06",
		},
	],
	formation: [
		{
			title: "Techniques de vente de prestige",
			organismeFormation: "Institut du Retail de Luxe",
			start: "2024-03",
			end: "2024-04",
		},
		{
			title: "Gestion des conflits en magasin",
			organismeFormation: "Retail Pro Formation",
			start: "2023-05",
			end: "2023-05",
		},
		{
			title: "Cegid Retail Y2, utilisateur avancé",
			organismeFormation: "Retail Pro Formation",
			start: "2022-02",
			end: "2022-03",
		},
	],
	certification: [
		{ title: "Sauveteur Secouriste du Travail (SST)", organismeCertification: "INRS" },
		{ title: "Cegid Retail Y2, utilisateur certifié", organismeCertification: "Cegid" },
		{ title: "TOEIC Listening & Reading 905/990", organismeCertification: "ETS" },
	],
	prize: [
		{ title: "Vendeuse du mois, 4 fois en 2024", domaine: "Retail" },
		{ title: "Meilleure progression fidélité 2024", domaine: "Fidélisation client" },
	],
	expertise: [
		{ title: "Vente conseil", level: "Expert" },
		{ title: "Gestion de caisse", level: "Expert" },
		{ title: "Merchandising visuel", level: "Senior" },
		{ title: "Fidélisation CRM", level: "Senior" },
		{ title: "Gestion de stocks", level: "Intermédiaire" },
	],
	language: [
		{ name: "Français", level: "Expert" },
		{ name: "Anglais", level: "Senior" },
		{ name: "Espagnol", level: "Junior" },
	],
	passion: [
		{ title: "Mode vintage & surcyclage", icon: "faTshirt" },
		{ title: "Sociologie de la consommation", icon: "faBook" },
		{ title: "Course à pied, 2 semi-marathons", icon: "faRunning" },
	],
	strength: [
		{
			title: "Empathie & écoute active",
			description: "Compréhension instantanée des attentes informulées du client.",
			icon: "faBrain",
		},
		{
			title: "Sang-froid",
			description: "Qualité de service préservée même en période de rush extrême.",
			icon: "faSeedling",
		},
		{
			title: "Sens du détail",
			description: "Exigence constante sur la propreté, la lumière et l’harmonie de l’espace.",
			icon: "faEye",
		},
		{
			title: "Esprit d’équipe",
			description: "Partage naturel des astuces de vente et dynamisation du collectif.",
			icon: "faHandsHelping",
		},
	],
	stat: [
		{ value: "+18 %", label: "de panier moyen grâce aux ventes croisées" },
		{ value: "98 %", label: "de satisfaction aux audits Client Mystère (2024)" },
		{ value: "+25 %", label: "d’adhésions au programme de fidélité en 12 mois" },
		{ value: "0", label: "incident de caisse non résolu en 3 ans" },
	],
	achievement: [
		{
			title: "Refonte du parcours client phygital",
			description: "Caisse mobile sur tablette et réaménagement du salon d’essayage VIP.",
			year: 2024,
			technology: "Caisse mobile",
		},
		{
			title: "Charte de merchandising par micro-saisons",
			description: "Guide visuel hebdomadaire adopté par toute l’équipe de vente.",
			year: 2024,
			technology: "Merchandising visuel",
		},
		{
			title: "Protocole caisse mobile étendu à 2 autres boutiques",
			description: "Transfert de méthode et formation des équipes partenaires.",
			year: 2025,
			technology: "Cegid",
		},
	],
	publication: [
		{
			title: "Guide d’accueil d’une clientèle internationale",
			journalName: "Boutique L’Élégance, intranet",
			description: "Guide interne de bonnes pratiques d’accueil et de vente-conseil.",
			start: "2024-03",
		},
	],
	volunteering: [
		{
			title: "Bénévole ateliers image & tri textile",
			organisation: "Association Tenue de Soi",
			location: "Paris",
			start: "2022-03",
			missions: [
				"Animation d’ateliers de préparation aux entretiens pour des personnes en réinsertion.",
				"Sélection et ajustement de tenues professionnelles adaptées à chaque morphologie.",
			],
		},
		{
			title: "Volontaire d’accueil",
			organisation: "Épicerie solidaire du quartier",
			location: "Lyon",
			start: "2020-09",
			end: "2021-06",
			missions: ["Accueil chaleureux et distribution hebdomadaire des denrées."],
		},
	],
	project: [
		{
			title: "Refonte du parcours client phygital",
			description:
				"Contexte : trafic physique en baisse de 10 % au profit du web, cabines d’essayage engorgées aux heures de pointe.",
			result:
				"Temps d’attente réduit de 35 %, achats d’accessoires en hausse de 12 %, protocole repris par 2 autres boutiques.",
			location: "Boutique L’Élégance, Paris",
			technology: "Caisse mobile, Cegid",
			start: "2024-02",
			end: "2024-10",
			missions: [
				"Déploiement d’une caisse mobile sur tablette pour désengorger le comptoir.",
				"Réaménagement du salon d’essayage privé pour la clientèle VIP.",
				"Création d’une charte de merchandising visuel hebdomadaire.",
			],
		},
	],
	socialMedia: [
		{ socialNetwork: "LinkedIn", username: "clara-delorme-retail", icon: "faLinkedin" },
		{ socialNetwork: "Instagram", username: "@clara.upcycle", icon: "faInstagram" },
	],
	competenceGroups: [
		{
			title: "Vente & relation client",
			items: [
				"Vente conseil B2C",
				"Ventes croisées",
				"Traitement des objections",
				"Fidélisation CRM",
				"Accueil clientèle internationale",
			],
		},
		{
			title: "Retail & opérations",
			items: [
				"Merchandising visuel",
				"Gestion de caisse",
				"Gestion de stocks & inventaires",
				"Click & collect",
				"Détaxe",
			],
		},
		{
			title: "Savoir-être",
			items: ["Écoute active", "Empathie", "Gestion du stress", "Esprit d’équipe", "Négociation"],
		},
	],
	skillGroups: [
		{
			title: "Outils",
			items: [
				{ name: "Cegid Retail Y2", level: "Expert" },
				{ name: "Fastmag", level: "Senior" },
				{ name: "Google Workspace", level: "Senior" },
				{ name: "SAP POS", level: "Intermédiaire" },
				{ name: "Excel", level: "Intermédiaire" },
			],
		},
		{
			title: "Méthodes de vente",
			items: [
				{ name: "Vente conseil", level: "Expert" },
				{ name: "SBAM", level: "Expert" },
				{ name: "Méthode CAB", level: "Senior" },
				{ name: "Merchandising visuel", level: "Senior" },
				{ name: "Fidélisation CRM", level: "Senior" },
			],
		},
	],
	tagGroups: [
		{
			title: "Mots-clés",
			items: [
				"retail",
				"mode",
				"prêt-à-porter",
				"expérience client",
				"vente omnicanale",
				"CRM",
				"merchandising",
				"click & collect",
				"formation d’équipe",
				"clientèle internationale",
				"fidélisation",
			],
		},
	],
};
