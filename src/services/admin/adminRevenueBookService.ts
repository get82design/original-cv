import type { OrderKind } from "../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import { formatParisDay, type RevenueBookRange, revenueBookWindow } from "./revenueBookPeriod";

/**
 * Livre des recettes (micro-entreprise) : une ligne par encaissement, à la date du paiement,
 * et une ligne négative par remboursement, à sa date. Exporté en CSV pour la déclaration URSSAF
 * et l'archivage. Montants bruts : les frais Stripe ne sont pas déduits.
 */

export type RevenueBookEntryType = "ENCAISSEMENT" | "REMBOURSEMENT";

export type RevenueBookEntry = {
	date: Date;
	type: RevenueBookEntryType;
	orderId: string;
	kind: OrderKind;
	productLabel: string;
	client: string;
	/** Signé : négatif pour un remboursement */
	amountCents: number;
	currency: string;
	listAmountCents: number | null;
	discountCents: number;
	stripePaymentIntentId: string | null;
};

export type RevenueBookTotals = {
	paymentsCount: number;
	paymentsCents: number;
	refundsCount: number;
	/** Positif : somme des montants remboursés */
	refundsCents: number;
	/** Encaissements − remboursements : le chiffre d'affaires de la période */
	netCents: number;
};

export type RevenueBookExport = {
	from: string;
	to: string;
	totals: RevenueBookTotals;
	csv: string;
	filename: string;
};

export const REVENUE_BOOK_PAYMENT_METHOD = "Paiement en ligne (Stripe)";

const KIND_LABELS: Record<OrderKind, string> = {
	CREDIT_PACK: "Pack de crédits",
	TEMPLATE_UNLOCK: "Modèle premium",
	CV_SLOT: "Emplacement CV",
	GUEST_PDF: "Impression PDF sans compte",
};

type OrderRow = {
	id: string;
	kind: OrderKind;
	productLabel: string;
	amountCents: number;
	currency: string;
	listAmountCents: number | null;
	discountCents: number;
	refundedAmountCents: number;
	stripePaymentIntentId: string | null;
	userId: string | null;
	customerEmail: string | null;
	user: { email: string | null } | null;
};

/** Identité du client : email du compte, sinon email saisi au paiement. */
export function revenueBookClient(row: OrderRow): string {
	const email = row.user?.email ?? row.customerEmail;
	if (email) return email;
	if (row.kind === "GUEST_PDF") return "Client sans compte";
	return row.userId ? "Client (compte)" : "Compte supprimé";
}

function baseEntry(row: OrderRow) {
	return {
		orderId: row.id,
		kind: row.kind,
		productLabel: row.productLabel,
		client: revenueBookClient(row),
		currency: row.currency,
		listAmountCents: row.listAmountCents,
		discountCents: row.discountCents,
		stripePaymentIntentId: row.stripePaymentIntentId,
	};
}

export function computeRevenueBookTotals(entries: RevenueBookEntry[]): RevenueBookTotals {
	let paymentsCount = 0;
	let paymentsCents = 0;
	let refundsCount = 0;
	let refundsCents = 0;
	for (const e of entries) {
		if (e.type === "ENCAISSEMENT") {
			paymentsCount++;
			paymentsCents += e.amountCents;
		} else {
			refundsCount++;
			refundsCents += -e.amountCents;
		}
	}
	return {
		paymentsCount,
		paymentsCents,
		refundsCount,
		refundsCents,
		netCents: paymentsCents - refundsCents,
	};
}

/** Montant en euros, virgule décimale (Excel FR) : 1234 → "12,34", -500 → "-5,00". */
export function formatCsvAmount(cents: number): string {
	const sign = cents < 0 ? "-" : "";
	const abs = Math.abs(cents);
	return `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
}

/**
 * Cellule texte : guillemets si besoin, et neutralisation des formules
 * (un libellé ou un email commençant par = + - @ ne doit pas s'exécuter dans un tableur).
 */
export function csvText(value: string): string {
	let v = value;
	if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
	if (/[";\n\r]/.test(v)) v = `"${v.replace(/"/g, '""')}"`;
	return v;
}

const CSV_HEADER = [
	"Date",
	"Type",
	"Référence commande",
	"Nature",
	"Client",
	"Mode de règlement",
	"Montant (€)",
	"Prix catalogue (€)",
	"Remise (€)",
	"Devise",
	"Référence Stripe",
];

/** CSV séparé par « ; », BOM UTF-8 et fins de ligne CRLF : s'ouvre tel quel dans Excel FR. */
export function buildRevenueBookCsv(
	entries: RevenueBookEntry[],
	totals: RevenueBookTotals,
	range: RevenueBookRange,
): string {
	const lines: string[] = [CSV_HEADER.join(";")];
	for (const e of entries) {
		const isPayment = e.type === "ENCAISSEMENT";
		lines.push(
			[
				formatParisDay(e.date),
				isPayment ? "Encaissement" : "Remboursement",
				csvText(e.orderId),
				csvText(`${KIND_LABELS[e.kind]} — ${e.productLabel}`),
				csvText(e.client),
				csvText(REVENUE_BOOK_PAYMENT_METHOD),
				formatCsvAmount(e.amountCents),
				isPayment && e.listAmountCents != null ? formatCsvAmount(e.listAmountCents) : "",
				isPayment && e.discountCents > 0 ? formatCsvAmount(e.discountCents) : "",
				csvText(e.currency.toUpperCase()),
				csvText(e.stripePaymentIntentId ?? ""),
			].join(";"),
		);
	}
	const fr = (day: string) => day.split("-").reverse().join("/");
	lines.push("");
	lines.push(`Période;Du ${fr(range.from)} au ${fr(range.to)}`);
	lines.push(
		`Total encaissements (${totals.paymentsCount});;;;;;${formatCsvAmount(totals.paymentsCents)}`,
	);
	lines.push(
		`Total remboursements (${totals.refundsCount});;;;;;${formatCsvAmount(-totals.refundsCents)}`,
	);
	lines.push(`Chiffre d'affaires de la période;;;;;;${formatCsvAmount(totals.netCents)}`);
	return `﻿${lines.join("\r\n")}\r\n`;
}

const ORDER_SELECT = {
	id: true,
	kind: true,
	productLabel: true,
	amountCents: true,
	currency: true,
	listAmountCents: true,
	discountCents: true,
	refundedAmountCents: true,
	refundedAt: true,
	paidAt: true,
	stripePaymentIntentId: true,
	userId: true,
	customerEmail: true,
	user: { select: { email: true } },
} as const;

export class AdminRevenueBookService {
	async listEntries(range: RevenueBookRange): Promise<RevenueBookEntry[]> {
		const window = revenueBookWindow(range);

		const [payments, refunds] = await Promise.all([
			// Toute commande encaissée, même remboursée depuis : le remboursement a sa propre ligne.
			prisma.order.findMany({
				where: {
					paidAt: window,
					status: { in: ["PAID", "REFUNDED", "PARTIALLY_REFUNDED"] },
				},
				select: ORDER_SELECT,
			}),
			prisma.order.findMany({
				where: { refundedAt: window, refundedAmountCents: { gt: 0 } },
				select: ORDER_SELECT,
			}),
		]);

		const entries: RevenueBookEntry[] = [
			...payments.flatMap((row) =>
				row.paidAt
					? [
							{
								...baseEntry(row),
								date: row.paidAt,
								type: "ENCAISSEMENT" as const,
								amountCents: row.amountCents,
							},
						]
					: [],
			),
			...refunds.flatMap((row) =>
				row.refundedAt
					? [
							{
								...baseEntry(row),
								date: row.refundedAt,
								type: "REMBOURSEMENT" as const,
								amountCents: -row.refundedAmountCents,
							},
						]
					: [],
			),
		];

		const cmp = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);
		return entries.sort(
			(a, b) =>
				a.date.getTime() - b.date.getTime() || cmp(a.orderId, b.orderId) || cmp(a.type, b.type),
		);
	}

	async exportCsv(range: RevenueBookRange): Promise<RevenueBookExport> {
		const entries = await this.listEntries(range);
		const totals = computeRevenueBookTotals(entries);
		return {
			from: range.from,
			to: range.to,
			totals,
			csv: buildRevenueBookCsv(entries, totals, range),
			filename: `livre-recettes_${range.from}_${range.to}.csv`,
		};
	}
}

export const adminRevenueBookService = new AdminRevenueBookService();
