import type { OrderKind } from "../../generated/prisma/enums";

/** Délai légal : rétractation après l'achat, et remboursement après réception de la demande. */
export const WITHDRAWAL_DELAY_DAYS = 14;
export const REFUND_DELAY_DAYS = 14;

const DAY_MS = 86_400_000;

export const WITHDRAWAL_PRODUCT_LABELS: Record<OrderKind, string> = {
	CREDIT_PACK: "Pack de crédits",
	TEMPLATE_UNLOCK: "Modèle premium",
	CV_SLOT: "Emplacement de CV",
	GUEST_PDF: "PDF sans compte",
};

/** Jour calendaire à Paris, au format AAAA-MM-JJ. */
export function parisIsoDay(at: Date): string {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Europe/Paris",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(at);
}

/** Nombre de jours calendaires (heure de Paris) entre deux instants. */
export function parisDaysBetween(from: Date, to: Date): number {
	return Math.round((Date.parse(parisIsoDay(to)) - Date.parse(parisIsoDay(from))) / DAY_MS);
}

/** Ex. « 24 décembre 2026 à 15:04 (heure de Paris) ». */
export function formatParisDateTime(at: Date): string {
	const day = new Intl.DateTimeFormat("fr-FR", {
		timeZone: "Europe/Paris",
		dateStyle: "long",
	}).format(at);
	const time = new Intl.DateTimeFormat("fr-FR", {
		timeZone: "Europe/Paris",
		hour: "2-digit",
		minute: "2-digit",
	}).format(at);
	return `${day} à ${time} (heure de Paris)`;
}

/** AAAA-MM-JJ → JJ/MM/AAAA (chaîne rendue telle quelle si le format est inattendu). */
export function formatIsoDay(day: string): string {
	const [y, m, d] = day.split("-");
	return y && m && d ? `${d}/${m}/${y}` : day;
}

export function refundDeadline(receivedAt: Date): Date {
	return new Date(receivedAt.getTime() + REFUND_DELAY_DAYS * DAY_MS);
}
