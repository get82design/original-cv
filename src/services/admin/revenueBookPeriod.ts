import { z } from "zod";

/**
 * Périodes calendaires du livre des recettes, à l'heure de Paris.
 * Module pur (pas de Prisma) : importable côté client pour les préréglages.
 */

export const REVENUE_BOOK_TIME_ZONE = "Europe/Paris";

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date attendue au format AAAA-MM-JJ");

/** Bornes incluses, jours calendaires (heure de Paris). Un peu plus de 3 ans au maximum. */
export const revenueBookRangeSchema = z
	.object({ from: isoDay, to: isoDay })
	.refine((r) => isValidIsoDay(r.from) && isValidIsoDay(r.to), {
		message: "Date invalide",
	})
	.refine((r) => r.from <= r.to, { message: "La date de début doit précéder la date de fin" })
	.refine((r) => daysBetween(r.from, r.to) <= 3 * 366, {
		message: "Période trop longue (3 ans maximum)",
	});

export type RevenueBookRange = z.infer<typeof revenueBookRangeSchema>;

function parseIsoDay(day: string): { y: number; m: number; d: number } {
	const [y, m, d] = day.split("-").map(Number);
	return { y: y ?? 0, m: m ?? 0, d: d ?? 0 };
}

function isValidIsoDay(day: string): boolean {
	const { y, m, d } = parseIsoDay(day);
	const date = new Date(Date.UTC(y, m - 1, d));
	return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function daysBetween(from: string, to: string): number {
	const a = parseIsoDay(from);
	const b = parseIsoDay(to);
	return (Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000;
}

function toIsoDay(y: number, m: number, d: number): string {
	const date = new Date(Date.UTC(y, m - 1, d));
	return date.toISOString().slice(0, 10);
}

/** Jour suivant (AAAA-MM-JJ). */
export function nextIsoDay(day: string): string {
	const { y, m, d } = parseIsoDay(day);
	return toIsoDay(y, m, d + 1);
}

/** Décalage de Paris par rapport à UTC à un instant donné, en ms (+1 h l'hiver, +2 h l'été). */
function parisOffsetMs(at: Date): number {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: REVENUE_BOOK_TIME_ZONE,
		hourCycle: "h23",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
	}).formatToParts(at);
	const get = (type: Intl.DateTimeFormatPartTypes) =>
		Number(parts.find((p) => p.type === type)?.value ?? 0);
	const asUtc = Date.UTC(
		get("year"),
		get("month") - 1,
		get("day"),
		get("hour"),
		get("minute"),
		get("second"),
	);
	return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** Instant UTC correspondant à minuit, heure de Paris, du jour donné. */
export function parisStartOfDay(day: string): Date {
	const { y, m, d } = parseIsoDay(day);
	const naive = Date.UTC(y, m - 1, d);
	let result = naive - parisOffsetMs(new Date(naive));
	// Changement d'heure entre les deux instants : on recale une fois.
	const check = parisOffsetMs(new Date(result));
	if (naive - check !== result) result = naive - check;
	return new Date(result);
}

/** Fenêtre [début, fin) en UTC pour une période incluse à l'heure de Paris. */
export function revenueBookWindow(range: RevenueBookRange): { gte: Date; lt: Date } {
	return { gte: parisStartOfDay(range.from), lt: parisStartOfDay(nextIsoDay(range.to)) };
}

/** Date au format JJ/MM/AAAA, heure de Paris. */
export function formatParisDay(at: Date): string {
	return new Intl.DateTimeFormat("fr-FR", {
		timeZone: REVENUE_BOOK_TIME_ZONE,
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	}).format(at);
}

export type RevenueBookGranularity = "month" | "quarter" | "year";

export type RevenueBookPreset = RevenueBookRange & { label: string };

const MONTH_LABELS = [
	"Janvier",
	"Février",
	"Mars",
	"Avril",
	"Mai",
	"Juin",
	"Juillet",
	"Août",
	"Septembre",
	"Octobre",
	"Novembre",
	"Décembre",
];

function lastDayOfMonth(y: number, m: number): number {
	return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Mois / année courants à Paris. */
function parisToday(now: Date): { y: number; m: number } {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: REVENUE_BOOK_TIME_ZONE,
		year: "numeric",
		month: "2-digit",
	}).formatToParts(now);
	const get = (type: Intl.DateTimeFormatPartTypes) =>
		Number(parts.find((p) => p.type === type)?.value ?? 0);
	return { y: get("year"), m: get("month") };
}

/**
 * Préréglages, du plus récent au plus ancien (période en cours comprise) :
 * 24 mois, 8 trimestres ou 4 années.
 */
export function revenueBookPresets(
	granularity: RevenueBookGranularity,
	now = new Date(),
): RevenueBookPreset[] {
	const { y, m } = parisToday(now);
	const presets: RevenueBookPreset[] = [];

	if (granularity === "month") {
		for (let i = 0; i < 24; i++) {
			const total = y * 12 + (m - 1) - i;
			const year = Math.floor(total / 12);
			const month = (total % 12) + 1;
			presets.push({
				label: `${MONTH_LABELS[month - 1]} ${year}`,
				from: toIsoDay(year, month, 1),
				to: toIsoDay(year, month, lastDayOfMonth(year, month)),
			});
		}
		return presets;
	}

	if (granularity === "quarter") {
		const currentQuarter = Math.floor((m - 1) / 3);
		for (let i = 0; i < 8; i++) {
			const total = y * 4 + currentQuarter - i;
			const year = Math.floor(total / 4);
			const q = total % 4;
			const firstMonth = q * 3 + 1;
			const lastMonth = firstMonth + 2;
			presets.push({
				label: `T${q + 1} ${year}`,
				from: toIsoDay(year, firstMonth, 1),
				to: toIsoDay(year, lastMonth, lastDayOfMonth(year, lastMonth)),
			});
		}
		return presets;
	}

	for (let i = 0; i < 4; i++) {
		const year = y - i;
		presets.push({ label: `Année ${year}`, from: `${year}-01-01`, to: `${year}-12-31` });
	}
	return presets;
}
