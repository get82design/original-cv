import {
	type DateFormat,
	formatPeriodeCv,
	formatYearCv,
	parsePeriodeCv,
} from "../../../utils/date";

/**
 * Le CV affiche un texte (`periode`, `year`) mais la base n’enregistre que `start` et `end`.
 * Ces fonctions reportent le texte modifié dans les dates au moment d’enregistrer.
 */
type DatedContent = {
	/** Typées `unknown` par les schémas (dates ou textes venant du JSON). */
	start?: unknown;
	end?: unknown;
	/** Textes du formulaire, absents des schémas. */
	periode?: unknown;
	year?: unknown;
};

type ItemDates = { start: Date; end: Date | null };
type DatesResult = { ok: true; dates: ItemDates; blank: boolean } | { ok: false; message: string };

/** Midi : le mois reste le même quel que soit le fuseau qui relit la date. */
const atNoon = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);

const asDate = (value: unknown) => (value instanceof Date ? value : new Date(value as DateFormat));

const storedDates = (content: DatedContent): ItemDates => ({
	start: asDate(content.start),
	end: content.end ? asDate(content.end) : null,
});

const displayedPeriode = (start: unknown, end: unknown) =>
	formatPeriodeCv(start as DateFormat, end as DateFormat);

/** Texte vide ou identique aux dates : on garde les dates telles quelles. */
function readText(value: unknown, displayed: string) {
	const text = String(value ?? "").trim();
	return { changed: text !== displayed, text };
}

export function datesFromPeriode(
	content: DatedContent,
	displayed = displayedPeriode(content.start, content.end),
): DatesResult {
	const dates = storedDates(content);
	const { changed, text } = readText(content.periode, displayed);
	if (!changed || !text) return { ok: true, dates, blank: !text };

	const parsed = parsePeriodeCv(text);
	if (!parsed) {
		return {
			ok: false,
			message: `Période non reconnue : « ${text} ». Exemples : janv 2020 à mars 2022, depuis mai 2022`,
		};
	}
	const end = parsed.end instanceof Date ? parsed.end : null;
	if (end && end < parsed.start) {
		return { ok: false, message: `La période « ${text} » se termine avant de commencer` };
	}
	return {
		ok: true,
		dates: { start: atNoon(parsed.start), end: end ? atNoon(end) : null },
		blank: false,
	};
}

/** Publication : une date unique, sans « à aujourd’hui » quand la fin manque. */
export const datesFromPublication = (content: DatedContent) =>
	datesFromPeriode(content, displayedPeriode(content.start, content.end || content.start));

/** Étude : l’année affichée est celle de la fin, sinon celle du début. */
export function datesFromYear(content: DatedContent): DatesResult {
	const dates = storedDates(content);
	const { changed, text } = readText(
		content.year,
		formatYearCv(content.start as DateFormat, content.end as DateFormat),
	);
	if (!changed || !text) return { ok: true, dates, blank: !text };

	if (!/^(19|20)\d{2}$/.test(text)) {
		return { ok: false, message: `Année non reconnue : « ${text} ». Exemple : 2022` };
	}
	const withYear = (date: Date) => {
		const next = new Date(date);
		next.setFullYear(Number(text));
		return next;
	};
	if (!dates.end)
		return { ok: true, dates: { start: withYear(dates.start), end: null }, blank: false };
	const end = withYear(dates.end);
	return {
		ok: true,
		dates: { start: new Date(Math.min(dates.start.getTime(), end.getTime())), end },
		blank: false,
	};
}

/** Champs à enregistrer. Sans texte, `withoutDates` évite d’afficher la date obligatoire en base. */
export function datesToSave<S extends { withoutDates?: boolean | undefined }>(
	content: DatedContent & { settings?: S | undefined },
	result: DatesResult,
) {
	const { settings } = content;
	const blank = result.ok && result.blank;
	return {
		...(result.ok ? result.dates : storedDates(content)),
		// Recalculé à chaque fois : les réglages d’un élément sont recopiés sur les nouveaux.
		...(settings && blank !== !!settings.withoutDates
			? { settings: { ...settings, withoutDates: blank } }
			: {}),
	};
}

/** Élément enregistré sans période ni année (`settings` : JSON lu en base). */
export function hasNoDates(settings: unknown): boolean {
	return (settings as { withoutDates?: unknown } | null | undefined)?.withoutDates === true;
}
