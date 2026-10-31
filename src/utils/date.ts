export type DateFormat = Date | string | number;

export const dateToStringMonthYear = (date: DateFormat): string | null => {
	if (date) {
		const _date = new Date(date);
		return _date
			.toLocaleDateString("fr-FR", { month: "short", year: "numeric" })
			.replace(/\./g, "");
	}
	return null;
};

/** Valeur d’une période de CV, telle que saisie dans le sélecteur (début + fin ou « aujourd’hui »). */
export interface PeriodeCvParsed {
	start: Date;
	end: Date | "aujourd'hui" | null;
}

const MOIS_COURTS = Array.from({ length: 12 }, (_, month) =>
	new Date(2000, month, 1)
		.toLocaleDateString("fr-FR", { month: "short" })
		.replace(/\./g, "")
		.toLowerCase(),
);

function parseMoisAnnee(mois: string, annee: string): Date | null {
	const month = MOIS_COURTS.indexOf(mois.replace(/\./g, "").toLowerCase());
	return month < 0 ? null : new Date(Number(annee), month, 1);
}

/**
 * Relit une période affichée dans le CV (« De janv 2023 à mars 2024 », « De mai 2022 à aujourd’hui »)
 * pour préremplir le sélecteur. Retourne null si le texte ne suit pas ce format (saisie libre).
 */
export const parsePeriodeCv = (label: string | null | undefined): PeriodeCvParsed | null => {
	if (!label) return null;
	const match = label
		.trim()
		.match(/^De\s+(\S+)\s+(\d{4})(?:\s+à\s+(?:(aujourd['’]hui)|(\S+)\s+(\d{4})))?$/i);
	if (!match) return null;
	const start = parseMoisAnnee(match[1] ?? "", match[2] ?? "");
	if (!start) return null;
	if (match[3]) return { start, end: "aujourd'hui" };
	if (match[4] && match[5]) {
		const end = parseMoisAnnee(match[4], match[5]);
		return end ? { start, end } : null;
	}
	return { start, end: null };
};
