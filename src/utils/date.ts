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

/**
 * Période affichée dans le CV : « De janv 2023 à mars 2024 », « De mai 2022 à aujourd'hui » sans date
 * de fin, « mars 2024 » si tout tient dans un seul mois. Se relit avec `parsePeriodeCv`.
 */
export const formatPeriodeCv = (
	start: DateFormat | null | undefined,
	end: DateFormat | null | undefined,
): string => {
	if (!start) return "";
	const from = dateToStringMonthYear(start) ?? "";
	const to = end ? dateToStringMonthYear(end) : "aujourd'hui";
	return from === to ? from : `De ${from} à ${to}`;
};

/** Année affichée pour une étude : celle de la fin, sinon celle du début. */
export const formatYearCv = (
	start: DateFormat | null | undefined,
	end: DateFormat | null | undefined,
): string => {
	const date = end || start;
	return date ? String(new Date(date).getFullYear()) : "";
};

/** Valeur d’une période de CV, telle que saisie dans le sélecteur (début + fin ou « aujourd’hui »). */
export interface PeriodeCvParsed {
	start: Date;
	end: Date | "aujourd'hui" | null;
}

/** Sans accent, point ni majuscule : « Févr. » et « fevr » sont le même mois. */
const normaliser = (texte: string) =>
	texte
		.normalize("NFD")
		.replace(/[\u0300-\u036f.]/g, "")
		.replace(/’/g, "'")
		.toLowerCase()
		.trim();

const nomsDesMois = (month: "short" | "long") =>
	Array.from({ length: 12 }, (_, index) =>
		normaliser(new Date(2000, index, 1).toLocaleDateString("fr-FR", { month })),
	);
const MOIS_COURTS = nomsDesMois("short");
const MOIS_LONGS = nomsDesMois("long");

/** « mars 2024 », « 03/2024 » ou « 2024 » (premier ou dernier mois de l’année selon la position). */
function parseMoisAnnee(texte: string, moisSiAnneeSeule: number): Date | null {
	const match = texte.match(/^(?:(\d{1,2})\/|([a-z]+)\s+)?((?:19|20)\d{2})$/);
	if (!match) return null;
	let month = moisSiAnneeSeule;
	if (match[1]) month = Number(match[1]) - 1;
	else if (match[2]) {
		month = Math.max(MOIS_COURTS.indexOf(match[2]), MOIS_LONGS.indexOf(match[2]));
	}
	return month < 0 || month > 11 ? null : new Date(Number(match[3]), month, 1);
}

const EN_COURS = /^(aujourd'hui|present|maintenant|en cours|ce jour)$/;

/**
 * Relit une période de CV, choisie dans le sélecteur ou tapée à la main : « De janv 2023 à mars 2024 »,
 * « 01/2023 - 03/2024 », « 2019 - 2021 », « Depuis mai 2022 », « mars 2024 ».
 * Retourne null si le texte n’est pas compris.
 */
export const parsePeriodeCv = (label: string | null | undefined): PeriodeCvParsed | null => {
	const texte = normaliser(label ?? "");
	const sansDe = texte.replace(/^(de|depuis)\s+/, "");
	const parts = sansDe.split(/\s+(?:jusqu'a|a)\s+|\s*[-–—]\s*/);
	const [debut = "", fin] = parts;
	const start = parseMoisAnnee(debut, 0);
	if (!start || parts.length > 2) return null;
	if (fin === undefined) {
		// « De mai 2022 » : toujours en cours ; « mai 2022 » : ce mois-là seulement
		return { start, end: sansDe === texte ? parseMoisAnnee(debut, 11) : null };
	}
	if (EN_COURS.test(fin)) return { start, end: "aujourd'hui" };
	const end = parseMoisAnnee(fin, 11);
	return end ? { start, end } : null;
};
