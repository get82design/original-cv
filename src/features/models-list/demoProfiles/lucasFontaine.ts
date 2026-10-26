import type { DemoProfile } from "./types";

/** Lucas Fontaine — chargé de marketing digital et de contenu (créatif, junior). */
export const lucasFontaine: DemoProfile = {
	id: "lucas-fontaine",
	photo: "/assets/demo-profiles/lucas-fontaine.jpg",
	header: {
		prenom: "Lucas",
		nom: "Fontaine",
		subtitle: "Chargé de Marketing Digital & Création de Contenu",
		email: "lucas.fontaine@example.com",
		phone: "06 39 98 45 67",
		location: "Toulouse, France",
	},
	description:
		"Jeune professionnel du marketing digital formé en alternance, je conçois des contenus sociaux, vidéo et e-mail qui font grandir des communautés locales. En 2 ans d’alternance puis 1 an en agence, j’ai multiplié par 2,2 l’audience Instagram d’une coopérative et lancé une newsletter lue par 38 % de ses abonnés. Je souhaite rejoindre une équipe marketing où je pourrai gagner en responsabilités sur la stratégie de contenu.",
	philosophy: {
		citation:
			"Une bonne idée ne suffit pas : elle doit être racontée dans le bon format, au bon moment, à la bonne personne. Je crois aux marques qui parlent comme des humains, testent vite et mesurent tout.",
	},
	experience: [
		{
			title: "Chargé de marketing digital",
			company: "Studio Pimento (agence de communication)",
			location: "Toulouse",
			start: "2025-09",
			missions: [
				"Gestion des réseaux sociaux de 5 clients locaux (food, artisanat, culture).",
				"Création de contenus (visuels, Reels, vidéos courtes) et calendrier éditorial.",
				"Suivi des performances (GA4, Meta Business Suite) et reportings mensuels.",
				"Rédaction web optimisée SEO pour les sites clients.",
			],
		},
		{
			title: "Chargé de communication digitale (alternance)",
			company: "Coopérative Les Jardins du Sud",
			location: "Toulouse",
			start: "2023-09",
			end: "2025-08",
			missions: [
				"Animation d’Instagram, Facebook et TikTok : +120 % d’abonnés en 12 mois.",
				"Lancement et rédaction d’une newsletter mensuelle (38 % d’ouverture).",
				"Production d’une série vidéo de 12 épisodes sur les producteurs.",
			],
		},
		{
			title: "Assistant marketing (stage)",
			company: "Kiwi Mobility (start-up)",
			location: "Toulouse",
			start: "2023-04",
			end: "2023-08",
			missions: [
				"Veille concurrentielle et benchmark de 15 acteurs.",
				"Tests A/B d’objets d’e-mails.",
			],
		},
		{
			title: "Équipier polyvalent / serveur (job étudiant)",
			company: "Café des Arts",
			location: "Toulouse",
			start: "2020-09",
			end: "2023-03",
			missions: [
				"Accueil client, service en période de rush, gestion de la caisse.",
				"Autonomie et sens du service.",
			],
		},
	],
	education: [
		{
			title: "Master Marketing & Communication Digitale (alternance)",
			school: "École Supérieure de Marketing Digital",
			degree: "Master",
			city: "Toulouse",
			start: "2023-09",
			end: "2025-06",
		},
		{
			title: "BUT Techniques de Commercialisation",
			school: "Institut Universitaire de Technologie",
			degree: "BUT",
			city: "Toulouse",
			start: "2020-09",
			end: "2023-06",
		},
		{
			title: "Baccalauréat général, spécialités SES et mathématiques",
			school: "Lycée général",
			degree: "Baccalauréat",
			city: "Toulouse",
			start: "2017-09",
			end: "2020-06",
		},
	],
	formation: [
		{
			title: "Google Analytics 4, niveau avancé",
			organismeFormation: "Académie Digitale",
			start: "2024-01",
			end: "2024-02",
		},
		{
			title: "Rédaction web & SEO",
			organismeFormation: "Académie Digitale",
			start: "2024-04",
			end: "2024-05",
		},
		{
			title: "Montage vidéo avec Premiere Pro",
			organismeFormation: "Académie Digitale",
			start: "2023-10",
			end: "2023-11",
		},
	],
	certification: [
		{ title: "Google Analytics Certification", organismeCertification: "Google" },
		{ title: "Content Marketing", organismeCertification: "HubSpot Academy" },
		{ title: "Digital Marketing Associate", organismeCertification: "Meta" },
	],
	prize: [
		{
			title: "1er prix, Concours de campagne étudiante 2024",
			domaine: "Communication",
		},
		{ title: "Finaliste, Trophées du Marketing Étudiant 2023", domaine: "Marketing" },
	],
	expertise: [
		{ title: "Réseaux sociaux", level: "Senior" },
		{ title: "Création de contenu", level: "Senior" },
		{ title: "Rédaction web / SEO", level: "Intermédiaire" },
		{ title: "Analytics", level: "Intermédiaire" },
		{ title: "Email marketing", level: "Intermédiaire" },
		{ title: "Montage vidéo", level: "Intermédiaire" },
	],
	language: [
		{ name: "Français", level: "Expert" },
		{ name: "Anglais", level: "Intermédiaire" },
		{ name: "Espagnol", level: "Junior" },
	],
	passion: [
		{ title: "Photo & vidéo de rue", icon: "faCamera" },
		{ title: "Podcasts culture et média", icon: "faPodcast" },
		{ title: "Basket", icon: "faBasketballBall" },
		{ title: "Voyage sac à dos", icon: "faPlane" },
	],
	strength: [
		{
			title: "Créativité",
			description: "Idées de formats et ton de marque qui se démarquent.",
			icon: "faLightbulb",
		},
		{
			title: "Curiosité",
			description: "Veille des tendances et test rapide de nouvelles pratiques.",
			icon: "faSearch",
		},
		{
			title: "Adaptabilité",
			description: "Plusieurs clients, plusieurs univers, un même niveau d’exigence.",
			icon: "faCompass",
		},
		{
			title: "Sens du collectif",
			description: "Travail fluide avec le design, le commercial et la direction.",
			icon: "faUsers",
		},
	],
	stat: [
		{ value: "+120 %", label: "d’abonnés Instagram en 12 mois" },
		{ value: "4,8 %", label: "de taux d’engagement moyen" },
		{ value: "+35 %", label: "de trafic organique en 6 mois" },
		{ value: "38 %", label: "d’ouverture de la newsletter" },
	],
	achievement: [
		{
			title: "Série vidéo « Au cœur du champ »",
			description: "12 épisodes courts à la rencontre des producteurs de la coopérative.",
			year: 2024,
			technology: "Premiere Pro",
		},
		{
			title: "Refonte de la newsletter mensuelle",
			description: "Nouveau format, segmentation et tests d’objets.",
			year: 2024,
			technology: "Mailchimp",
		},
		{
			title: "Campagne de lancement d’un magasin de producteurs",
			description: "Teasing, partenariats et événement d’ouverture relayé en vidéo.",
			year: 2025,
			technology: "Meta Ads, Canva",
		},
	],
	publication: [
		{
			title: "Les 5 erreurs du community management local",
			journalName: "Blog Le Fil Marketing",
			description: "Article invité sur les erreurs fréquentes des commerces de proximité.",
			start: "2025-03",
			url: "https://lucas-fontaine.example/blog/cm-local",
		},
	],
	volunteering: [
		{
			title: "Responsable communication",
			organisation: "Association étudiante Toulouse Solidaire",
			location: "Toulouse",
			start: "2021-09",
			end: "2023-06",
			missions: [
				"Création des affiches et animation des réseaux sociaux.",
				"Communication de 3 événements de collecte.",
			],
		},
		{
			title: "Bénévole de collecte alimentaire",
			organisation: "Banque alimentaire locale",
			location: "Toulouse",
			start: "2022-11",
			missions: ["Participation à deux collectes par an."],
		},
	],
	project: [
		{
			title: "Lancement d’un magasin de producteurs",
			description: "Contexte : ouverture d’un point de vente collectif sans notoriété locale.",
			result: "1 200 visiteurs le premier week-end et 3 articles dans la presse locale.",
			location: "Coopérative Les Jardins du Sud, Toulouse",
			technology: "Meta Ads, Canva, Mailchimp",
			start: "2024-09",
			end: "2025-02",
			missions: [
				"Teasing sur 6 semaines et partenariats avec 8 producteurs.",
				"Événement d’ouverture relayé en vidéo.",
			],
		},
		{
			title: "Portfolio et site personnel",
			description: "Conception, rédaction et mise en ligne de 6 études de cas.",
			result: "Site en ligne, utilisé dans toutes mes candidatures.",
			location: "Projet personnel",
			technology: "Webflow, Figma",
			start: "2025-05",
			end: "2025-07",
			missions: [
				"Maquettes sous Figma et intégration sous Webflow.",
				"Rédaction de 6 études de cas chiffrées.",
			],
		},
	],
	socialMedia: [
		{ socialNetwork: "LinkedIn", username: "lucas-fontaine-digital", icon: "faLinkedin" },
		{ socialNetwork: "Instagram", username: "@lucas.cadre", icon: "faInstagram" },
		{ socialNetwork: "TikTok", username: "@lucas.contenu", icon: "faTiktok" },
	],
	competenceGroups: [
		{
			title: "Contenu & social media",
			items: [
				"Stratégie éditoriale",
				"Community management",
				"Création de visuels",
				"Vidéo courte",
				"Newsletter",
			],
		},
		{
			title: "Performance & analyse",
			items: [
				"Analytics (GA4)",
				"SEO / rédaction web",
				"Publicité sociale",
				"Tests A/B",
				"Reporting",
			],
		},
		{
			title: "Savoir-être",
			items: ["Créativité", "Curiosité", "Adaptabilité", "Travail en équipe"],
		},
	],
	skillGroups: [
		{
			title: "Réseaux & publicité",
			items: [
				{ name: "Meta Business Suite", level: "Senior" },
				{ name: "Google Analytics 4", level: "Intermédiaire" },
				{ name: "Mailchimp", level: "Intermédiaire" },
				{ name: "SEMrush", level: "Junior" },
			],
		},
		{
			title: "Création",
			items: [
				{ name: "Canva", level: "Senior" },
				{ name: "CapCut", level: "Senior" },
				{ name: "Premiere Pro", level: "Intermédiaire" },
				{ name: "Figma", level: "Intermédiaire" },
				{ name: "WordPress", level: "Intermédiaire" },
				{ name: "Webflow", level: "Junior" },
			],
		},
	],
	tagGroups: [
		{
			title: "Mots-clés",
			items: [
				"marketing digital",
				"réseaux sociaux",
				"content marketing",
				"SEO",
				"newsletter",
				"vidéo courte",
				"community management",
				"Instagram",
				"TikTok",
				"GA4",
				"storytelling",
				"marque locale",
			],
		},
	],
};
