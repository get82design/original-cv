import type { Level } from "@/services/schemas/enums";

/** Mois au format `AAAA-MM` (converti en Date par `buildDemoFormValues`). */
export type DemoMonth = string;

export type DemoMission = string;

/**
 * Contenu pur d’un profil exemple : aucun id, aucun style, aucun réglage de template.
 * La mise en forme (settings par item) est ajoutée par `buildDemoFormValues`.
 * Toutes les sections sont renseignées : c’est le template qui choisit ce qu’il active.
 */
export type DemoProfile = {
	/** Slug stable (clés React, tests, association template ↔ persona) */
	id: string;
	/** Portrait carré (public/assets/demo-profiles), servi tel quel comme valeur `photo` du CV */
	photo: string;
	header: {
		prenom: string;
		nom: string;
		subtitle: string;
		email: string;
		phone: string;
		location: string;
	};
	description: string;
	philosophy: { citation: string; author?: string };
	experience: {
		title: string;
		company: string;
		location?: string;
		start: DemoMonth;
		end?: DemoMonth;
		missions: DemoMission[];
	}[];
	education: {
		title: string;
		school: string;
		degree: string;
		city?: string;
		start: DemoMonth;
		end?: DemoMonth;
	}[];
	formation: {
		title: string;
		organismeFormation: string;
		start: DemoMonth;
		end?: DemoMonth;
	}[];
	certification: { title: string; organismeCertification: string }[];
	prize: { title: string; domaine: string; icon?: string }[];
	expertise: { title: string; level: Level }[];
	language: { name: string; level: Level }[];
	passion: { title: string; icon: string }[];
	strength: { title: string; description: string; icon: string }[];
	stat: { value: string; label: string }[];
	achievement: { title: string; description: string; year: number; technology?: string }[];
	publication: {
		title: string;
		journalName: string;
		description?: string;
		start: DemoMonth;
		url?: string;
	}[];
	volunteering: {
		title: string;
		organisation: string;
		location?: string;
		start: DemoMonth;
		end?: DemoMonth;
		missions: DemoMission[];
	}[];
	project: {
		title: string;
		description: string;
		result: string;
		location?: string;
		technology?: string;
		start: DemoMonth;
		end?: DemoMonth;
		missions: DemoMission[];
	}[];
	socialMedia: { socialNetwork: string; username: string; icon: string }[];
	/**
	 * Liste maître « compétences / skills / tags » : mêmes savoir-faire, trois rendus.
	 * - `competenceGroups` : noms seuls, groupés ;
	 * - `skillGroups` : noms + niveau ;
	 * - `tagGroups` : mots-clés courts.
	 */
	competenceGroups: { title: string; items: string[] }[];
	skillGroups: { title: string; items: { name: string; level: Level }[] }[];
	tagGroups: { title: string; items: string[] }[];
};
