import type { DemoProfile } from "./types";

/** Inès Marchand — infirmière coordinatrice, gériatrie et soins palliatifs (santé, senior). */
export const inesMarchand: DemoProfile = {
	id: "ines-marchand",
	photo: "/assets/demo-profiles/ines-marchand.jpg",
	header: {
		prenom: "Inès",
		nom: "Marchand",
		subtitle: "Infirmière Coordinatrice (IDEC) — Gériatrie & soins palliatifs",
		email: "ines.marchand@example.com",
		phone: "06 39 98 34 56",
		location: "Bordeaux, France",
	},
	description:
		"Infirmière diplômée d’État depuis 12 ans, dont 5 comme coordinatrice d’une équipe de 22 soignants en EHPAD. Spécialiste de l’accompagnement du grand âge, de la prévention des risques et des soins palliatifs, je place la bientraitance et la qualité du dialogue avec les familles au cœur de mes pratiques. Je souhaite évoluer vers un poste de cadre de santé ou de coordinatrice de plusieurs structures.",
	philosophy: {
		citation:
			"Soigner, c’est d’abord reconnaître la personne derrière la fragilité. Un geste technique réussi ne vaut que s’il est accompagné d’une parole, d’un regard, d’un temps pris. La qualité des soins se mesure à la dignité qu’ils préservent.",
	},
	experience: [
		{
			title: "Infirmière coordinatrice (IDEC)",
			company: "Résidence Les Tilleuls (EHPAD, 80 lits)",
			location: "Bordeaux",
			start: "2021-03",
			missions: [
				"Encadrement de 22 soignants (infirmiers, aides-soignants, AMP) et élaboration des plannings.",
				"Coordination des projets de soins personnalisés avec médecins, familles et résidents.",
				"Pilotage de la qualité : protocoles, indicateurs, gestion des événements indésirables.",
				"Déploiement du dossier de soins informatisé et formation des équipes.",
				"−35 % de chutes en 2 ans ; 94 % de satisfaction des familles.",
			],
		},
		{
			title: "Infirmière en service de gériatrie",
			company: "Centre Hospitalier Aquitaine Sud",
			location: "Bordeaux",
			start: "2016-01",
			end: "2021-02",
			missions: [
				"Soins techniques, surveillance clinique et soins de plaies complexes.",
				"Référente soins palliatifs du service et accompagnement de fin de vie.",
				"Tutrice de stagiaires infirmiers et de nouveaux arrivants.",
			],
		},
		{
			title: "Infirmière en médecine polyvalente",
			company: "Clinique Saint-Michel",
			location: "Mérignac",
			start: "2013-09",
			end: "2015-12",
			missions: [
				"Prise en charge de patients en pluripathologie, éducation thérapeutique.",
				"Gestion des urgences relatives et astreintes de nuit.",
			],
		},
		{
			title: "Infirmière remplaçante",
			company: "Intérim santé Sud-Ouest",
			location: "Gironde",
			start: "2012-09",
			end: "2013-08",
			missions: [
				"Missions courtes en EHPAD, cliniques et à domicile.",
				"Adaptation rapide à chaque équipe et à chaque organisation de soins.",
			],
		},
	],
	education: [
		{
			title: "Diplôme d’État d’Infirmier",
			school: "Institut de Formation en Soins Infirmiers",
			degree: "Diplôme d’État",
			city: "Bordeaux",
			start: "2009-09",
			end: "2012-07",
		},
		{
			title: "Baccalauréat ST2S",
			school: "Lycée général et technologique",
			degree: "Baccalauréat",
			city: "Bordeaux",
			start: "2006-09",
			end: "2009-06",
		},
	],
	formation: [
		{
			title: "Troubles neurocognitifs & accompagnement",
			organismeFormation: "Institut de Formation en Santé",
			start: "2023-03",
			end: "2023-04",
		},
		{
			title: "Prévention des chutes de la personne âgée",
			organismeFormation: "Institut de Formation en Santé",
			start: "2022-01",
			end: "2022-02",
		},
		{
			title: "Management d’équipe soignante",
			organismeFormation: "Institut de Formation en Santé",
			start: "2021-05",
			end: "2021-07",
		},
		{
			title: "DU Soins palliatifs",
			organismeFormation: "Faculté de Médecine de Bordeaux",
			start: "2018-10",
			end: "2019-06",
		},
	],
	certification: [
		{
			title: "AFGSU niveau 2 (actualisée 2024)",
			organismeCertification: "Centre d’enseignement des soins d’urgence",
		},
		{
			title: "Praticienne Humanitude, niveau 1",
			organismeCertification: "Organisme de formation agréé",
		},
		{ title: "Référente douleur", organismeCertification: "Comité de lutte contre la douleur" },
	],
	prize: [
		{ title: "Prix de la Bientraitance 2023", domaine: "Santé" },
		{ title: "Trophées de l’innovation en EHPAD 2024, mention de l’équipe", domaine: "Gériatrie" },
	],
	expertise: [
		{ title: "Soins gériatriques", level: "Expert" },
		{ title: "Soins palliatifs", level: "Senior" },
		{ title: "Coordination d’équipe", level: "Senior" },
		{ title: "Gestion des risques & qualité", level: "Senior" },
		{ title: "Dossier de soins informatisé", level: "Senior" },
		{ title: "Soins de plaies", level: "Intermédiaire" },
	],
	language: [
		{ name: "Français", level: "Expert" },
		{ name: "Anglais", level: "Intermédiaire" },
		{ name: "Espagnol", level: "Junior" },
	],
	passion: [
		{ title: "Jardinage", icon: "faLeaf" },
		{ title: "Natation", icon: "faSwimmer" },
		{ title: "Lecture, romans et essais", icon: "faBookOpen" },
		{ title: "Cuisine du marché", icon: "faUtensils" },
	],
	strength: [
		{
			title: "Bienveillance",
			description: "Présence calme et rassurante auprès des résidents et des familles.",
			icon: "faHandHoldingHeart",
		},
		{
			title: "Rigueur",
			description: "Traçabilité, protocoles et double vérification systématiques.",
			icon: "faShieldAlt",
		},
		{
			title: "Leadership",
			description: "Équipe stable et engagée, avec un faible turn-over.",
			icon: "faUsers",
		},
		{
			title: "Résistance au stress",
			description: "Sang-froid lors des urgences, des nuits et des situations de fin de vie.",
			icon: "faHeartbeat",
		},
	],
	stat: [
		{ value: "22", label: "soignants encadrés" },
		{ value: "80", label: "résidents coordonnés" },
		{ value: "−35 %", label: "de chutes en 2 ans" },
		{ value: "94 %", label: "de satisfaction des familles" },
	],
	achievement: [
		{
			title: "Protocole de prévention des chutes",
			description:
				"Évaluation multifactorielle, ateliers d’équilibre et révision des aménagements.",
			year: 2022,
			technology: "Évaluation gériatrique",
		},
		{
			title: "Déploiement du dossier de soins informatisé",
			description: "Formation et accompagnement de 22 soignants au nouvel outil.",
			year: 2023,
			technology: "Dossier de soins informatisé",
		},
		{
			title: "Ouverture d’une unité Alzheimer de 14 places",
			description: "Projet de soins, équipe dédiée et aménagement sécurisé.",
			year: 2024,
			technology: "Humanitude",
		},
	],
	publication: [
		{
			title: "Prévention des chutes en EHPAD : retour de 24 mois",
			journalName: "Congrès régional de gériatrie",
			description: "Poster présentant les résultats du plan de prévention des chutes.",
			start: "2023-10",
		},
	],
	volunteering: [
		{
			title: "Bénévole d’accompagnement de fin de vie",
			organisation: "Association Présence & Écoute",
			location: "Bordeaux",
			start: "2018-05",
			missions: [
				"Veilles auprès de personnes en fin de vie, deux soirs par mois.",
				"Écoute et soutien des proches.",
			],
		},
		{
			title: "Formatrice bénévole aux gestes qui sauvent",
			organisation: "Mairie de quartier",
			location: "Bordeaux",
			start: "2022-01",
			missions: ["Initiations ouvertes au public, quatre sessions par an."],
		},
	],
	project: [
		{
			title: "Unité Alzheimer de 14 places",
			description:
				"Contexte : demande croissante de places adaptées aux troubles neurocognitifs dans la résidence.",
			result: "Ouverture dans les délais, 100 % des places occupées en 3 mois.",
			location: "Résidence Les Tilleuls, Bordeaux",
			technology: "Projet de soins personnalisé, Humanitude",
			start: "2023-06",
			end: "2024-09",
			missions: [
				"Rédaction du cahier des charges et du projet de soins.",
				"Recrutement et formation de l’équipe dédiée.",
				"Aménagement sécurisé et partenariat avec les familles.",
			],
		},
		{
			title: "Plan de prévention des chutes",
			description: "Contexte : hausse des chutes chez les résidents les plus fragiles.",
			result: "Chutes en baisse de 35 % sur 24 mois.",
			location: "Résidence Les Tilleuls, Bordeaux",
			technology: "Évaluation multifactorielle",
			start: "2022-01",
			end: "2022-12",
			missions: [
				"Évaluation multifactorielle de chaque résident à risque.",
				"Ateliers d’équilibre et révision des aménagements.",
			],
		},
	],
	socialMedia: [{ socialNetwork: "LinkedIn", username: "ines-marchand-idec", icon: "faLinkedin" }],
	competenceGroups: [
		{
			title: "Soins & clinique",
			items: [
				"Soins gériatriques",
				"Soins palliatifs",
				"Soins de plaies",
				"Prise en charge de la douleur",
				"Troubles neurocognitifs",
			],
		},
		{
			title: "Coordination & qualité",
			items: [
				"Encadrement d’équipe",
				"Planning & organisation",
				"Gestion des événements indésirables",
				"Projet de soins personnalisé",
				"Relation avec les familles",
			],
		},
		{
			title: "Savoir-être",
			items: ["Bienveillance", "Rigueur", "Leadership", "Gestion du stress", "Communication"],
		},
	],
	skillGroups: [
		{
			title: "Clinique",
			items: [
				{ name: "Évaluation gériatrique (AGGIR, MMS)", level: "Expert" },
				{ name: "Soins palliatifs", level: "Senior" },
				{ name: "Gestion de la douleur", level: "Senior" },
				{ name: "Soins de plaies", level: "Intermédiaire" },
				{ name: "Humanitude", level: "Junior" },
			],
		},
		{
			title: "Management & outils",
			items: [
				{ name: "Encadrement d’équipe", level: "Senior" },
				{ name: "Gestion des risques", level: "Senior" },
				{ name: "Dossier de soins informatisé", level: "Senior" },
				{ name: "Planning", level: "Intermédiaire" },
				{ name: "Pack Office", level: "Intermédiaire" },
			],
		},
	],
	tagGroups: [
		{
			title: "Mots-clés",
			items: [
				"gériatrie",
				"EHPAD",
				"soins palliatifs",
				"coordination",
				"management d’équipe",
				"qualité des soins",
				"bientraitance",
				"Alzheimer",
				"prévention des chutes",
				"AFGSU",
				"douleur",
				"familles",
			],
		},
	],
};
