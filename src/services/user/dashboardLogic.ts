/** Logique pure du dashboard utilisateur (testable sans base). */

export type ProfileSectionCounts = {
	/** Téléphone, ville ou photo renseignés */
	hasContact: boolean;
	hasDescription: boolean;
	experiences: number;
	educations: number;
	formations: number;
	skillGroups: number;
	competenceGroups: number;
	languages: number;
};

export type ProfileCompleteness = {
	percent: number;
	filled: number;
	total: number;
	/** Libellés des rubriques à compléter, dans l'ordre d'affichage */
	missing: string[];
};

/** Mesure l'avancement du profil sur 6 rubriques clés (pas toutes les sections du CV). */
export function computeProfileCompleteness(counts: ProfileSectionCounts): ProfileCompleteness {
	const sections: { label: string; done: boolean }[] = [
		{ label: "Coordonnées", done: counts.hasContact },
		{ label: "Description", done: counts.hasDescription },
		{ label: "Expériences", done: counts.experiences > 0 },
		{ label: "Formation", done: counts.educations > 0 || counts.formations > 0 },
		{ label: "Compétences", done: counts.skillGroups > 0 || counts.competenceGroups > 0 },
		{ label: "Langues", done: counts.languages > 0 },
	];
	const filled = sections.filter((s) => s.done).length;
	return {
		percent: Math.round((filled / sections.length) * 100),
		filled,
		total: sections.length,
		missing: sections.filter((s) => !s.done).map((s) => s.label),
	};
}

export type DashboardNextActionKind =
	| "CREATE_PROFILE"
	| "COMPLETE_PROFILE"
	| "CREATE_CV"
	| "DOWNLOAD_CV"
	| "MATCH_JOB";

/** Une seule action proposée, par ordre de priorité (friction bienveillante). */
export function pickNextAction(input: {
	hasProfile: boolean;
	profilePercent: number;
	cvCount: number;
	downloadCount: number;
}): DashboardNextActionKind {
	if (!input.hasProfile) return "CREATE_PROFILE";
	if (input.profilePercent < 100 && input.cvCount === 0) return "COMPLETE_PROFILE";
	if (input.cvCount === 0) return "CREATE_CV";
	if (input.downloadCount === 0) return "DOWNLOAD_CV";
	return "MATCH_JOB";
}

export type DashboardActivityType = "DOWNLOAD" | "AI" | "PURCHASE";

export type DashboardActivity = {
	id: string;
	type: DashboardActivityType;
	at: Date;
	label: string;
	cvId: string | null;
	cvTitle: string | null;
};

/** Fusionne plusieurs sources, plus récent d'abord, et garde les `limit` premiers. */
export function mergeActivity(sources: DashboardActivity[][], limit: number): DashboardActivity[] {
	return sources
		.flat()
		.sort((a, b) => b.at.getTime() - a.at.getTime())
		.slice(0, limit);
}
