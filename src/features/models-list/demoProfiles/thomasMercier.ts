import type { DemoProfile } from "./types";

/** Thomas Mercier — développeur full-stack JavaScript / TypeScript (tech). */
export const thomasMercier: DemoProfile = {
	id: "thomas-mercier",
	photo: "/assets/demo-profiles/thomas-mercier.jpg",
	header: {
		prenom: "Thomas",
		nom: "Mercier",
		subtitle: "Développeur Full-Stack JavaScript & TypeScript",
		email: "thomas.mercier@example.com",
		phone: "06 39 98 56 78",
		location: "Lille, France",
	},
	description:
		"Développeur full-stack spécialisé React, Next.js et Node.js, j’aime livrer des produits rapides, accessibles et faciles à faire évoluer. J’ai migré un dashboard SaaS de 15 000 utilisateurs vers une architecture modulaire et divisé son temps de chargement par deux. Je vise un poste de Lead Frontend ou d’ingénieur full-stack senior dans une équipe produit à fort impact (CDI ou freelance, télétravail ou hybride Paris/Lille).",
	philosophy: {
		citation:
			"Un bon code n’est pas seulement un code qui compile : c’est un code lisible, facilement testable et pensé pour évoluer sans douleur. L’élégance technique doit toujours servir l’accessibilité et la rapidité d’usage pour l’utilisateur final.",
	},
	experience: [
		{
			title: "Développeur Full-Stack",
			company: "TechScale Studio",
			location: "Paris (hybride)",
			start: "2023-02",
			end: "2025-06",
			missions: [
				"Développement de fonctionnalités de bout en bout : front interactif, logique métier, schémas de base de données.",
				"Revues de code quotidiennes, documentation technique, mentorat de profils juniors.",
				"Mise en conformité WCAG 2.1 AA de toute la plateforme.",
				"Pipeline CI/CD GitHub Actions avec audits Lighthouse systématiques.",
			],
		},
		{
			title: "Développeur Frontend Junior",
			company: "WebCraft Agency",
			location: "Lille",
			start: "2021-09",
			end: "2023-01",
			missions: [
				"Intégration responsive de 14 sites vitrines et e-commerce (Shopify, WordPress headless, React).",
				"Connexion d’API tierces (Stripe, Algolia, Sendgrid).",
			],
		},
		{
			title: "Développeur web en alternance",
			company: "Agence Pixel Nord",
			location: "Lille",
			start: "2020-09",
			end: "2021-08",
			missions: [
				"Intégration de maquettes en HTML, CSS et JavaScript.",
				"Correction d’anomalies et tests multi-navigateurs.",
			],
		},
	],
	education: [
		{
			title: "Concepteur Développeur d’Applications (titre RNCP niveau 6)",
			school: "Campus Numérique Lille",
			degree: "Titre RNCP niveau 6",
			city: "Lille",
			start: "2020-09",
			end: "2021-08",
		},
		{
			title: "DUT Informatique",
			school: "IUT des Hauts-de-France",
			degree: "DUT",
			city: "Lille",
			start: "2017-09",
			end: "2019-06",
		},
	],
	formation: [
		{
			title: "Next.js avancé & performance web",
			organismeFormation: "Académie du Web",
			start: "2024-02",
			end: "2024-03",
		},
		{
			title: "Domain-Driven Design, fondamentaux",
			organismeFormation: "Atelier Architecte Logiciel",
			start: "2024-09",
			end: "2024-09",
		},
		{
			title: "Accessibilité numérique WCAG 2.1 / RGAA",
			organismeFormation: "Académie du Web",
			start: "2023-04",
			end: "2023-05",
		},
	],
	certification: [
		{
			title: "AWS Certified Developer – Associate",
			organismeCertification: "Amazon Web Services",
		},
		{ title: "Professional Scrum Master I", organismeCertification: "Scrum.org" },
		{ title: "Référent accessibilité numérique", organismeCertification: "Académie du Web" },
	],
	prize: [
		{ title: "2e place, Hackathon Lille Tech 2022", domaine: "Hackathon" },
		{ title: "Prix du public, Open Source Challenge Hauts-de-France 2023", domaine: "Open source" },
	],
	expertise: [
		{ title: "React", level: "Expert" },
		{ title: "TypeScript", level: "Expert" },
		{ title: "Next.js", level: "Senior" },
		{ title: "Node.js", level: "Senior" },
		{ title: "PostgreSQL", level: "Intermédiaire" },
		{ title: "AWS", level: "Intermédiaire" },
	],
	language: [
		{ name: "Français", level: "Expert" },
		{ name: "Anglais", level: "Senior" },
		{ name: "Japonais", level: "Débutant" },
	],
	passion: [
		{ title: "Jeux rétro, pixel art & PICO-8", icon: "faGamepad" },
		{ title: "Jeux de société de stratégie", icon: "faChess" },
		{ title: "Vélo, longues sorties", icon: "faBicycle" },
	],
	strength: [
		{
			title: "Esprit d’analyse & rigueur",
			description: "Résolution méthodique des anomalies, sans précipitation.",
			icon: "faSearch",
		},
		{
			title: "Pédagogie",
			description: "Vulgarisation des enjeux techniques auprès des équipes design et produit.",
			icon: "faUserGraduate",
		},
		{
			title: "Veille proactive",
			description: "Expérimentation raisonnée des nouveaux outils et frameworks du web.",
			icon: "faBinoculars",
		},
		{
			title: "Fiabilité",
			description: "Livraisons tenues et code qui reste maintenable dans le temps.",
			icon: "faShieldAlt",
		},
	],
	stat: [
		{ value: "−42 %", label: "de LCP après la refonte Next.js (SSR)" },
		{ value: "99,8 %", label: "d’uptime sur les API REST et GraphQL" },
		{ value: "85 %", label: "de couverture de tests sur les modules critiques" },
		{ value: "1 500+", label: "utilisateurs actifs de son extension Chrome open source" },
	],
	achievement: [
		{
			title: "Extension Chrome « PerfLens »",
			description: "Analyse de performance web, open source, 12 contributeurs externes.",
			year: 2023,
			technology: "TypeScript, API Chrome",
		},
		{
			title: "Design system interne",
			description: "Bibliothèque de composants accessibles documentée sous Storybook.",
			year: 2024,
			technology: "React, Storybook",
		},
		{
			title: "Migration du monolithe vers des modules",
			description: "Découpage progressif de l’application sans interruption de service.",
			year: 2024,
			technology: "React 18, TypeScript",
		},
	],
	publication: [
		{
			title: "Réduire de 42 % le LCP d’une app Next.js",
			journalName: "Blog personnel",
			description: "Retour d’expérience chiffré sur la refonte de performance.",
			start: "2024-05",
			url: "https://thomas-mercier.example/blog/lcp-nextjs",
		},
		{
			title: "Tester ses composants sans douleur",
			journalName: "Meetup React Lille",
			description: "Conférence sur les stratégies de test des composants React.",
			start: "2024-11",
		},
	],
	volunteering: [
		{
			title: "Mentor bénévole en développement web",
			organisation: "Les Ateliers du Code",
			location: "Lille",
			start: "2022-02",
			missions: [
				"Accompagnement hebdomadaire de personnes en reconversion sur HTML, CSS et JavaScript.",
			],
		},
		{
			title: "Traducteur de documentation open source",
			organisation: "Communauté francophone",
			start: "2021-06",
			missions: ["Traduction et relecture de guides officiels en français."],
		},
	],
	project: [
		{
			title: "Refonte du dashboard analytique SaaS",
			description:
				"Contexte : monolithe vieillissant, latences sur l’affichage des graphiques en direct pour 15 000 utilisateurs.",
			result:
				"Mémoire côté client divisée par deux, temps de build réduit de 60 %, tickets d’affichage en baisse de 70 %.",
			location: "TechScale Studio, Paris",
			technology: "React 18, TypeScript, Tailwind CSS, React Query, WebSockets",
			start: "2024-01",
			end: "2024-09",
			missions: [
				"Migration progressive vers une architecture modulaire.",
				"WebSockets et requêtes paginées pour fluidifier les flux de données.",
				"Pipeline CI/CD avec audits Lighthouse.",
			],
		},
		{
			title: "PerfLens, extension Chrome open source",
			description: "Mesure des Core Web Vitals sur n’importe quelle page, avec export CSV.",
			result: "Plus de 1 500 utilisateurs actifs et 12 contributeurs externes.",
			location: "Projet personnel",
			technology: "TypeScript, API Chrome",
			start: "2022-10",
			end: "2024-12",
			missions: [
				"Conception de l’interface et de l’API d’extension.",
				"Animation de la communauté et revue des contributions.",
			],
		},
	],
	socialMedia: [
		{ socialNetwork: "GitHub", username: "tmercier-dev", icon: "faGithub" },
		{ socialNetwork: "LinkedIn", username: "thomas-mercier-dev", icon: "faLinkedin" },
		{ socialNetwork: "Site", username: "thomas-mercier.example", icon: "faGlobe" },
	],
	competenceGroups: [
		{
			title: "Frontend",
			items: [
				"Interfaces React",
				"Rendu serveur (SSR)",
				"Accessibilité WCAG",
				"Performance web",
				"Design system",
			],
		},
		{
			title: "Backend & données",
			items: ["API REST / GraphQL", "Modélisation de données", "Temps réel", "Cache"],
		},
		{
			title: "Qualité & delivery",
			items: [
				"Tests automatisés",
				"CI/CD",
				"Revue de code",
				"Documentation technique",
				"Méthodes agiles",
			],
		},
	],
	skillGroups: [
		{
			title: "Frontend",
			items: [
				{ name: "TypeScript", level: "Expert" },
				{ name: "React", level: "Expert" },
				{ name: "Next.js", level: "Senior" },
				{ name: "Tailwind CSS", level: "Senior" },
			],
		},
		{
			title: "Backend & données",
			items: [
				{ name: "Node.js", level: "Senior" },
				{ name: "PostgreSQL", level: "Intermédiaire" },
				{ name: "Prisma", level: "Intermédiaire" },
				{ name: "GraphQL", level: "Intermédiaire" },
			],
		},
		{
			title: "Outils & qualité",
			items: [
				{ name: "Git / GitHub", level: "Senior" },
				{ name: "Jest / Playwright", level: "Senior" },
				{ name: "Docker", level: "Intermédiaire" },
				{ name: "AWS (S3, CloudFront)", level: "Intermédiaire" },
			],
		},
	],
	tagGroups: [
		{
			title: "Mots-clés",
			items: [
				"React",
				"Next.js",
				"TypeScript",
				"Node.js",
				"Tailwind",
				"PostgreSQL",
				"GraphQL",
				"Docker",
				"CI/CD",
				"TDD",
				"Accessibilité",
				"Performance web",
				"Open source",
				"Agile",
			],
		},
	],
};
