import { describe, expect, it } from "vitest";
import { BirthDateSchema } from "../../src/services/schemas/enums";
import {
	computeAge,
	formatBirthDateLine,
	isValidBirthDate,
	parseBirthDate,
} from "../../src/utils/birthDate";

const NOW = new Date(2026, 9, 14); // 14/10/2026 (heure locale)

describe("parseBirthDate", () => {
	it("parse une date civile valide", () => {
		expect(parseBirthDate("1991-03-12")).toEqual({ year: 1991, month: 3, day: 12 });
	});

	it("rejette format ou calendrier invalide", () => {
		expect(parseBirthDate("12/03/1991")).toBeNull();
		expect(parseBirthDate("1991-13-01")).toBeNull();
		expect(parseBirthDate("1991-02-30")).toBeNull();
		expect(parseBirthDate("2023-02-29")).toBeNull();
		expect(parseBirthDate("")).toBeNull();
		expect(parseBirthDate(null)).toBeNull();
	});

	it("accepte le 29 février d’une année bissextile", () => {
		expect(parseBirthDate("2000-02-29")).toEqual({ year: 2000, month: 2, day: 29 });
	});
});

describe("computeAge", () => {
	it("anniversaire pas encore passé", () => {
		expect(computeAge("1991-10-15", NOW)).toBe(34);
	});

	it("jour même de l’anniversaire", () => {
		expect(computeAge("1991-10-14", NOW)).toBe(35);
	});

	it("lendemain de l’anniversaire", () => {
		expect(computeAge("1991-10-13", NOW)).toBe(35);
	});

	it("mois d’anniversaire pas encore atteint", () => {
		expect(computeAge("1991-12-01", NOW)).toBe(34);
	});

	it("né un 29 février : anniversaire le 1er mars les années non bissextiles", () => {
		expect(computeAge("2000-02-29", new Date(2025, 1, 28))).toBe(24);
		expect(computeAge("2000-02-29", new Date(2025, 2, 1))).toBe(25);
		expect(computeAge("2000-02-29", new Date(2028, 1, 29))).toBe(28);
	});

	it("date future ou invalide → null", () => {
		expect(computeAge("2026-10-15", NOW)).toBeNull();
		expect(computeAge("abc", NOW)).toBeNull();
		expect(computeAge(undefined, NOW)).toBeNull();
	});

	it("né aujourd’hui → 0", () => {
		expect(computeAge("2026-10-14", NOW)).toBe(0);
	});
});

describe("isValidBirthDate / BirthDateSchema", () => {
	it("accepte une date plausible", () => {
		expect(isValidBirthDate("1991-03-12", NOW)).toBe(true);
		expect(BirthDateSchema.safeParse("1991-03-12").success).toBe(true);
	});

	it("rejette le futur, > 120 ans et les formats invalides", () => {
		expect(isValidBirthDate("2999-01-01", NOW)).toBe(false);
		expect(isValidBirthDate("1800-01-01", NOW)).toBe(false);
		expect(BirthDateSchema.safeParse("2999-01-01").success).toBe(false);
		expect(BirthDateSchema.safeParse("not-a-date").success).toBe(false);
	});
});

describe("formatBirthDateLine", () => {
	it("masquée par défaut (none / absent) : vide même avec une date", () => {
		expect(formatBirthDateLine("1991-03-12", "none", NOW)).toBe("");
		expect(formatBirthDateLine("1991-03-12", undefined, NOW)).toBe("");
		expect(formatBirthDateLine("1991-03-12", null, NOW)).toBe("");
	});

	it("mode âge", () => {
		expect(formatBirthDateLine("1991-03-12", "age", NOW)).toBe("35 ans");
		expect(formatBirthDateLine("2026-01-01", "age", NOW)).toBe("0 an");
		expect(formatBirthDateLine("2025-01-01", "age", NOW)).toBe("1 an");
	});

	it("mode date entière JJ/MM/AAAA", () => {
		expect(formatBirthDateLine("1991-03-02", "date", NOW)).toBe("02/03/1991");
	});

	it("vide si pas de date ou date invalide", () => {
		expect(formatBirthDateLine(null, "age", NOW)).toBe("");
		expect(formatBirthDateLine("", "date", NOW)).toBe("");
		expect(formatBirthDateLine("2999-01-01", "age", NOW)).toBe("");
	});
});
