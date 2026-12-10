import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import {
	adminRevenueBookService,
	buildRevenueBookCsv,
	computeRevenueBookTotals,
	csvText,
	formatCsvAmount,
	type RevenueBookEntry,
} from "../../../src/services/admin/adminRevenueBookService";
import { createTestUser } from "../../utils/create-test-user";

const NOVEMBER = { from: "2026-11-01", to: "2026-11-30" };

describe("livre des recettes : commandes de la période", () => {
	it("encaissements à la date de paiement, remboursements en négatif à leur date", async () => {
		const user = await createTestUser();
		const inNov = new Date("2026-11-10T10:00:00.000Z");
		const inOct = new Date("2026-10-20T10:00:00.000Z");
		const inDec = new Date("2026-12-02T10:00:00.000Z");

		await prismaTest.order.createMany({
			data: [
				{
					id: "o_paid",
					userId: user.id,
					status: "PAID",
					productLabel: "Pack 10",
					amountCents: 500,
					listAmountCents: 600,
					discountCents: 100,
					stripeSessionId: "cs_paid",
					stripePaymentIntentId: "pi_paid",
					stripePriceId: "price_a",
					paidAt: inNov,
					createdAt: inNov,
				},
				{
					// Payée en octobre, remboursée en novembre : seul le remboursement compte en novembre
					id: "o_refund_later",
					userId: user.id,
					status: "REFUNDED",
					kind: "TEMPLATE_UNLOCK",
					productLabel: "Valencia",
					amountCents: 300,
					refundedAmountCents: 300,
					refundedAt: inNov,
					stripeSessionId: "cs_refund_later",
					stripePriceId: "price_b",
					paidAt: inOct,
					createdAt: inOct,
				},
				{
					// Payée en novembre, remboursée en partie en décembre : encaissement seulement
					id: "o_partial_dec",
					status: "PARTIALLY_REFUNDED",
					kind: "GUEST_PDF",
					productLabel: "Impression",
					customerEmail: "invite@example.com",
					amountCents: 399,
					refundedAmountCents: 100,
					refundedAt: inDec,
					stripeSessionId: "cs_partial_dec",
					stripePriceId: "price_c",
					paidAt: inNov,
					createdAt: inNov,
				},
				{
					id: "o_pending",
					userId: user.id,
					status: "PENDING",
					productLabel: "En attente",
					amountCents: 999,
					stripeSessionId: "cs_pending",
					stripePriceId: "price_d",
					createdAt: inNov,
				},
				{
					id: "o_expired",
					userId: user.id,
					status: "EXPIRED",
					productLabel: "Expirée",
					amountCents: 999,
					stripeSessionId: "cs_expired",
					stripePriceId: "price_e",
					createdAt: inNov,
				},
				{
					id: "o_october",
					userId: user.id,
					status: "PAID",
					productLabel: "Octobre",
					amountCents: 4000,
					stripeSessionId: "cs_october",
					stripePriceId: "price_f",
					paidAt: inOct,
					createdAt: inOct,
				},
			],
		});

		const entries = await adminRevenueBookService.listEntries(NOVEMBER);
		expect(entries.map((e) => [e.orderId, e.type, e.amountCents])).toEqual([
			["o_paid", "ENCAISSEMENT", 500],
			["o_partial_dec", "ENCAISSEMENT", 399],
			["o_refund_later", "REMBOURSEMENT", -300],
		]);
		expect(entries.find((e) => e.orderId === "o_paid")?.client).toBe(user.email);
		expect(entries.find((e) => e.orderId === "o_partial_dec")?.client).toBe("invite@example.com");

		const result = await adminRevenueBookService.exportCsv(NOVEMBER);
		expect(result.totals).toEqual({
			paymentsCount: 2,
			paymentsCents: 899,
			refundsCount: 1,
			refundsCents: 300,
			netCents: 599,
		});
		expect(result.filename).toBe("livre-recettes_2026-11-01_2026-11-30.csv");

		const december = await adminRevenueBookService.exportCsv({
			from: "2026-12-01",
			to: "2026-12-31",
		});
		expect(december.totals.netCents).toBe(-100);
	});

	it("bornes à l'heure de Paris : un paiement du 30/11 à 23 h 30 compte en novembre", async () => {
		// 30/11 23 h 30 à Paris = 22 h 30 UTC ; 1er/12 0 h 30 à Paris = 30/11 23 h 30 UTC
		await prismaTest.order.createMany({
			data: [
				{
					id: "o_last_evening",
					status: "PAID",
					kind: "GUEST_PDF",
					productLabel: "Impression",
					amountCents: 399,
					stripeSessionId: "cs_last_evening",
					stripePriceId: "price_a",
					paidAt: new Date("2026-11-30T22:30:00.000Z"),
				},
				{
					id: "o_after_midnight",
					status: "PAID",
					kind: "GUEST_PDF",
					productLabel: "Impression",
					amountCents: 399,
					stripeSessionId: "cs_after_midnight",
					stripePriceId: "price_a",
					paidAt: new Date("2026-11-30T23:30:00.000Z"),
				},
			],
		});

		const entries = await adminRevenueBookService.listEntries(NOVEMBER);
		expect(entries.map((e) => e.orderId)).toEqual(["o_last_evening"]);
		expect(entries[0]?.client).toBe("Client sans compte");
	});

	it("compte supprimé : la recette reste, le client est anonymisé", async () => {
		await prismaTest.order.create({
			data: {
				id: "o_deleted_user",
				status: "PAID",
				productLabel: "Pack 10",
				amountCents: 500,
				stripeSessionId: "cs_deleted_user",
				stripePriceId: "price_a",
				paidAt: new Date("2026-11-05T10:00:00.000Z"),
			},
		});
		const entries = await adminRevenueBookService.listEntries(NOVEMBER);
		expect(entries[0]?.client).toBe("Compte supprimé");
	});
});

describe("livre des recettes : CSV", () => {
	it("montants en euros avec virgule", () => {
		expect(formatCsvAmount(1234)).toBe("12,34");
		expect(formatCsvAmount(5)).toBe("0,05");
		expect(formatCsvAmount(-500)).toBe("-5,00");
		expect(formatCsvAmount(0)).toBe("0,00");
	});

	it("texte : guillemets et formules neutralisées", () => {
		expect(csvText("Pack 10")).toBe("Pack 10");
		expect(csvText("Pack; promo")).toBe('"Pack; promo"');
		expect(csvText('Le "pack"')).toBe('"Le ""pack"""');
		expect(csvText("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
		expect(csvText("@evil")).toBe("'@evil");
	});

	it("en-tête, lignes, totaux, BOM et CRLF", () => {
		const entries: RevenueBookEntry[] = [
			{
				date: new Date("2026-11-10T10:00:00.000Z"),
				type: "ENCAISSEMENT",
				orderId: "o1",
				kind: "CREDIT_PACK",
				productLabel: "Pack 10",
				client: "a@example.com",
				amountCents: 500,
				currency: "eur",
				listAmountCents: 600,
				discountCents: 100,
				stripePaymentIntentId: "pi_1",
			},
			{
				date: new Date("2026-11-12T10:00:00.000Z"),
				type: "REMBOURSEMENT",
				orderId: "o0",
				kind: "CV_SLOT",
				productLabel: "Emplacement",
				client: "Compte supprimé",
				amountCents: -300,
				currency: "eur",
				listAmountCents: 300,
				discountCents: 0,
				stripePaymentIntentId: null,
			},
		];
		const totals = computeRevenueBookTotals(entries);
		const csv = buildRevenueBookCsv(entries, totals, NOVEMBER);

		expect(csv.startsWith("﻿")).toBe(true);
		const lines = csv.slice(1).split("\r\n");
		expect(lines[0]).toBe(
			"Date;Type;Référence commande;Nature;Client;Mode de règlement;Montant (€);Prix catalogue (€);Remise (€);Devise;Référence Stripe",
		);
		expect(lines[1]).toBe(
			"10/11/2026;Encaissement;o1;Pack de crédits — Pack 10;a@example.com;Paiement en ligne (Stripe);5,00;6,00;1,00;EUR;pi_1",
		);
		expect(lines[2]).toBe(
			"12/11/2026;Remboursement;o0;Emplacement CV — Emplacement;Compte supprimé;Paiement en ligne (Stripe);-3,00;;;EUR;",
		);
		expect(lines).toContain("Période;Du 01/11/2026 au 30/11/2026");
		expect(lines).toContain("Total encaissements (1);;;;;;5,00");
		expect(lines).toContain("Total remboursements (1);;;;;;-3,00");
		expect(lines).toContain("Chiffre d'affaires de la période;;;;;;2,00");
	});
});
