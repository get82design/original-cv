import type { DemoProfile } from "./types";

/** Sarah Benali — architecte DE-HMONP, construction bas-carbone (conception). */
export const sarahBenali: DemoProfile = {
	id: "sarah-benali",
	photo: "/assets/demo-profiles/sarah-benali.jpg",
	header: {
		prenom: "Sarah",
		nom: "Benali",
		subtitle: "Architecte DE-HMONP — Construction bas-carbone",
		email: "sarah.benali@example.com",
		phone: "06 39 98 23 45",
		location: "Paris, France",
	},
	description:
		"Architecte spécialisée en réhabilitation énergétique et matériaux biosourcés, j’accompagne les projets de l’esquisse à la réception avec une approche bas-carbone et patrimoniale. Je maîtrise le BIM sous Revit et la réglementation RE2020. Je recherche un poste de cheffe de projet en agence d’architecture ou d’ingénierie engagée dans la transition écologique (Auvergne-Rhône-Alpes ou Île-de-France).",
	philosophy: {
		citation:
			"Bâtir durablement, ce n’est pas rajouter une couche de technologie verte sur un modèle obsolète ; c’est d’abord respecter l’esprit du lieu, réemployer l’existant avec humilité et choisir des matières premières saines qui respirent avec leurs occupants. L’architecture de demain est celle qui soigne son impact.",
	},
	experience: [
		{
			title: "Architecte chargée de projet",
			company: "Atelier A+D Architecture",
			location: "Paris",
			start: "2022-09",
			end: "2025-06",
			missions: [
				"Suivi des dossiers de l’esquisse (ESQ) au DCE.",
				"Coordination inter-corps d’état avec bureaux de contrôle et artisans.",
				"Rédaction des CCTP et montage des permis de construire.",
				"Supervision de chantier de la phase PRO à la réception.",
			],
		},
		{
			title: "Assistante architecte (contrat de professionnalisation)",
			company: "Agence Urbain & Associés",
			location: "Nantes",
			start: "2020-09",
			end: "2022-08",
			missions: [
				"Pièces graphiques réglementaires : coupes, façades, détails constructifs.",
				"Images de synthèse pour les jurys de concours publics.",
			],
		},
		{
			title: "Stagiaire architecte",
			company: "Studio Arc-en-Ville",
			location: "Nantes",
			start: "2019-02",
			end: "2019-07",
			missions: ["Relevés de bâti, maquettes et participation aux phases d’esquisse."],
		},
	],
	education: [
		{
			title: "HMONP, habilitation à la maîtrise d’œuvre en nom propre",
			school: "École d’Architecture de Paris",
			degree: "HMONP",
			city: "Paris",
			start: "2023-09",
			end: "2024-06",
		},
		{
			title: "Diplôme d’État d’Architecte, grade Master",
			school: "École d’Architecture de Paris",
			degree: "Master",
			city: "Paris",
			start: "2019-09",
			end: "2022-06",
		},
		{
			title: "Licence en architecture",
			school: "École d’Architecture de Nantes",
			degree: "Licence",
			city: "Nantes",
			start: "2016-09",
			end: "2019-06",
		},
	],
	formation: [
		{
			title: "BIM manager, niveau 2",
			organismeFormation: "Institut du Numérique du Bâtiment",
			start: "2023-02",
			end: "2023-03",
		},
		{
			title: "RE2020 pour la maîtrise d’œuvre",
			organismeFormation: "Institut du Numérique du Bâtiment",
			start: "2023-06",
			end: "2023-06",
		},
		{
			title: "Construction paille & chanvre-chaux",
			organismeFormation: "Réseau Construire Sain",
			start: "2022-10",
			end: "2022-10",
		},
	],
	certification: [
		{ title: "Autodesk Certified Professional, Revit", organismeCertification: "Autodesk" },
		{
			title: "Référente RE2020",
			organismeCertification: "Institut du Numérique du Bâtiment",
		},
		{ title: "Accessibilité PMR", organismeCertification: "Organisme de formation agréé" },
	],
	prize: [
		{
			title: "1er Prix Jeune Espoir, Concours d’Architecture Régionale Durable 2023",
			domaine: "Architecture durable",
		},
		{
			title: "Mention spéciale, Concours Étudiant Habitat Bas-Carbone 2021",
			domaine: "Habitat",
		},
	],
	expertise: [
		{ title: "Réhabilitation énergétique", level: "Expert" },
		{ title: "BIM / Revit", level: "Expert" },
		{ title: "Matériaux biosourcés", level: "Senior" },
		{ title: "Rédaction de CCTP", level: "Senior" },
		{ title: "Réglementation ERP / PMR", level: "Senior" },
		{ title: "Rendu 3D", level: "Intermédiaire" },
	],
	language: [
		{ name: "Français", level: "Expert" },
		{ name: "Anglais", level: "Senior" },
		{ name: "Italien", level: "Intermédiaire" },
	],
	passion: [
		{ title: "Photographie argentique d’architecture brutaliste", icon: "faCamera" },
		{ title: "Ébénisterie, mobilier en bois de récupération", icon: "faHammer" },
		{ title: "Randonnée alpine", icon: "faMountain" },
	],
	strength: [
		{
			title: "Diplomatie & négociation",
			description:
				"Arbitrage entre contraintes budgétaires, exigences techniques et vision esthétique.",
			icon: "faHandshake",
		},
		{
			title: "Vision spatiale",
			description: "Transformer les contraintes de site en opportunités volumétriques.",
			icon: "faDrawPolygon",
		},
		{
			title: "Rigueur réglementaire",
			description: "Maîtrise des normes de sécurité incendie, ERP et accessibilité PMR.",
			icon: "faGavel",
		},
		{
			title: "Écoute du lieu",
			description: "Respect de l’existant, du patrimoine et des usages locaux.",
			icon: "faLeaf",
		},
	],
	stat: [
		{ value: "100 %", label: "de conformité RE2020 anticipée sur 3 chantiers" },
		{ value: "45", label: "logements livrés en structure mixte bois-béton" },
		{ value: "−30 %", label: "d’empreinte carbone (ACV du projet pilote)" },
		{ value: "2 400 m²", label: "de friche industrielle reconvertie" },
	],
	achievement: [
		{
			title: "Résidence de 45 logements bois-béton",
			description: "Livrée dans les délais, conforme RE2020 anticipée.",
			year: 2024,
			technology: "Structure mixte bois-béton",
		},
		{
			title: "Projet pilote à −30 % de carbone",
			description: "Analyse de cycle de vie comparative de trois variantes constructives.",
			year: 2023,
			technology: "Pleïades",
		},
		{
			title: "Pôle culturel & tiers-lieu dans une ancienne filature",
			description: "Conservation des charpentes métalliques et isolation biosourcée.",
			year: 2024,
			technology: "Revit",
		},
	],
	publication: [
		{
			title: "Réemployer une charpente métallique : retour sur une filature",
			journalName: "Revue Bâtir Sobre",
			description: "Retour d’expérience sur la conservation d’une charpente patrimoniale.",
			start: "2024-04",
		},
		{
			title: "Réhabiliter en biosourcé",
			journalName: "Rencontres du Bas-Carbone, Lyon",
			description: "Conférence sur les matériaux biosourcés en réhabilitation.",
			start: "2024-10",
		},
	],
	volunteering: [
		{
			title: "Membre active",
			organisation: "Collectif Réemploi Atelier",
			location: "Paris",
			start: "2021-09",
			missions: [
				"Sensibilisation des écoles d’architecture aux filières de réemploi locales.",
				"Chantiers participatifs d’abris d’urgence en matériaux de récupération.",
			],
		},
		{
			title: "Médiatrice du patrimoine",
			organisation: "Association locale des Journées du patrimoine",
			location: "Nantes",
			start: "2019-09",
			end: "2020-09",
			missions: ["Visites pour groupes scolaires sur l’évolution urbaine de la ville."],
		},
	],
	project: [
		{
			title: "Reconversion d’une filature en pôle culturel & tiers-lieu",
			description:
				"Contexte : friche protégée de 2 400 m², fortes déperditions thermiques et contraintes patrimoniales.",
			result:
				"400 tonnes de béton neuf évitées, besoins de chauffage divisés par 3, label Bâtiment Durable Francilien niveau Or.",
			location: "Île-de-France",
			technology: "Revit (BIM niveau 2), chanvre-chaux, paille comprimée",
			start: "2023-03",
			end: "2024-12",
			missions: [
				"Diagnostic de l’état du bâti et stratégie de conservation des charpentes.",
				"Maquette numérique partagée avec les bureaux d’études structure et fluides.",
				"Prescription d’une isolation biosourcée et suivi de chantier jusqu’à la réception.",
			],
		},
		{
			title: "Résidence de 45 logements bois-béton",
			description: "Immeuble collectif en structure mixte, conçu pour anticiper les seuils RE2020.",
			result: "Livraison sans retard, 100 % de conformité RE2020 anticipée.",
			location: "Paris",
			technology: "Structure mixte bois-béton, RE2020",
			start: "2022-10",
			end: "2024-06",
			missions: [
				"Coordination de 9 lots d’entreprises.",
				"Suivi du calendrier et des visas d’exécution.",
			],
		},
	],
	socialMedia: [
		{ socialNetwork: "LinkedIn", username: "sarah-benali-architecte", icon: "faLinkedin" },
		{ socialNetwork: "Behance", username: "sbenali-archi", icon: "faBehance" },
		{ socialNetwork: "Instagram", username: "@sarah.argentique", icon: "faInstagram" },
	],
	competenceGroups: [
		{
			title: "Conception & projet",
			items: [
				"Esquisse au DCE",
				"Réhabilitation énergétique",
				"Conception bas-carbone",
				"Rédaction de CCTP",
				"Permis de construire",
			],
		},
		{
			title: "Technique & réglementaire",
			items: [
				"Maquette BIM",
				"Réglementation RE2020",
				"Sécurité incendie ERP",
				"Accessibilité PMR",
				"Analyse de cycle de vie",
			],
		},
		{
			title: "Pilotage",
			items: [
				"Coordination inter-corps d’état",
				"Suivi de chantier",
				"Négociation",
				"Présentation aux jurys",
			],
		},
	],
	skillGroups: [
		{
			title: "Conception & BIM",
			items: [
				{ name: "Revit (BIM)", level: "Expert" },
				{ name: "AutoCAD", level: "Expert" },
				{ name: "SketchUp Pro", level: "Senior" },
				{ name: "Rhinoceros 3D", level: "Intermédiaire" },
			],
		},
		{
			title: "Rendu & communication",
			items: [
				{ name: "Enscape / Twinmotion", level: "Senior" },
				{ name: "V-Ray", level: "Intermédiaire" },
				{ name: "InDesign", level: "Senior" },
				{ name: "Photoshop / Illustrator", level: "Senior" },
			],
		},
		{
			title: "Normes & analyse",
			items: [
				{ name: "RE2020", level: "Senior" },
				{ name: "Pleïades (ACV)", level: "Intermédiaire" },
			],
		},
	],
	tagGroups: [
		{
			title: "Mots-clés",
			items: [
				"architecture",
				"bas-carbone",
				"réhabilitation",
				"biosourcé",
				"réemploi",
				"BIM",
				"RE2020",
				"patrimoine",
				"ERP",
				"PMR",
				"ACV",
				"chanvre-chaux",
				"bois-béton",
				"tiers-lieu",
			],
		},
	],
};
