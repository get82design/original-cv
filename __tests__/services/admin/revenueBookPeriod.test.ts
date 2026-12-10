import { describe, expect, it } from "vitest";
import {
	formatParisDay,
	nextIsoDay,
	parisStartOfDay,
	revenueBookPresets,
	revenueBookRangeSchema,
	revenueBookWindow,
} from "../../../src/services/admin/revenueBookPeriod";

describe("livre des recettes : périodes (heure de Paris)", () => {
	it("minuit à Paris en hiver (UTC+1) et en été (UTC+2)", () => {
		expect(parisStartOfDay("2026-01-15").toISOString()).toBe("2026-01-14T23:00:00.000Z");
		expect(parisStartOfDay("2026-07-01").toISOString()).toBe("2026-06-30T22:00:00.000Z");
	});

	it("jours de changement d'heure", () => {
		// Passage à l'heure d'été le 29/03/2026 à 2 h : minuit est encore en UTC+1
		expect(parisStartOfDay("2026-03-29").toISOString()).toBe("2026-03-28T23:00:00.000Z");
		expect(parisStartOfDay("2026-03-30").toISOString()).toBe("2026-03-29T22:00:00.000Z");
		// Retour à l'heure d'hiver le 25/10/2026 à 3 h : minuit est encore en UTC+2
		expect(parisStartOfDay("2026-10-25").toISOString()).toBe("2026-10-24T22:00:00.000Z");
		expect(parisStartOfDay("2026-10-26").toISOString()).toBe("2026-10-25T23:00:00.000Z");
	});

	it("fenêtre [début, fin) : le dernier jour est inclus en entier", () => {
		const w = revenueBookWindow({ from: "2026-11-01", to: "2026-11-30" });
		expect(w.gte.toISOString()).toBe("2026-10-31T23:00:00.000Z");
		expect(w.lt.toISOString()).toBe("2026-11-30T23:00:00.000Z");
		expect(nextIsoDay("2026-12-31")).toBe("2027-01-01");
	});

	it("date affichée à l'heure de Paris", () => {
		// 23 h 30 UTC le 31/12 = 0 h 30 le 1er janvier à Paris
		expect(formatParisDay(new Date("2026-12-31T23:30:00.000Z"))).toBe("01/01/2027");
	});

	it("validation de la période", () => {
		expect(revenueBookRangeSchema.safeParse({ from: "2026-01-01", to: "2026-03-31" }).success).toBe(
			true,
		);
		expect(revenueBookRangeSchema.safeParse({ from: "2026-03-01", to: "2026-01-31" }).success).toBe(
			false,
		);
		expect(revenueBookRangeSchema.safeParse({ from: "2026-02-30", to: "2026-03-01" }).success).toBe(
			false,
		);
		expect(revenueBookRangeSchema.safeParse({ from: "01/01/2026", to: "2026-03-01" }).success).toBe(
			false,
		);
		expect(revenueBookRangeSchema.safeParse({ from: "2020-01-01", to: "2026-01-01" }).success).toBe(
			false,
		);
	});

	it("préréglages : mois, trimestres, années, période en cours en tête", () => {
		const now = new Date("2026-01-10T12:00:00.000Z");

		const months = revenueBookPresets("month", now);
		expect(months).toHaveLength(24);
		expect(months[0]).toEqual({ label: "Janvier 2026", from: "2026-01-01", to: "2026-01-31" });
		expect(months[1]).toEqual({ label: "Décembre 2025", from: "2025-12-01", to: "2025-12-31" });
		expect(months.find((m) => m.label === "Février 2024")?.to).toBe("2024-02-29");

		const quarters = revenueBookPresets("quarter", now);
		expect(quarters).toHaveLength(8);
		expect(quarters[0]).toEqual({ label: "T1 2026", from: "2026-01-01", to: "2026-03-31" });
		expect(quarters[1]).toEqual({ label: "T4 2025", from: "2025-10-01", to: "2025-12-31" });

		const years = revenueBookPresets("year", now);
		expect(years.map((y) => y.label)).toEqual([
			"Année 2026",
			"Année 2025",
			"Année 2024",
			"Année 2023",
		]);
	});

	it("préréglages : le mois courant est celui de Paris", () => {
		// 31/12 23 h 30 UTC = déjà janvier à Paris
		const months = revenueBookPresets("month", new Date("2026-12-31T23:30:00.000Z"));
		expect(months[0]?.label).toBe("Janvier 2027");
	});
});
