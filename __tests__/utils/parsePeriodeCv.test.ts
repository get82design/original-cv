import { describe, expect, it } from "vitest";
import { dateToStringMonthYear, parsePeriodeCv } from "@/utils/date";

describe("parsePeriodeCv", () => {
	it("relit une période avec début et fin", () => {
		const parsed = parsePeriodeCv("De janv 2023 à mars 2024");
		expect(parsed?.start).toEqual(new Date(2023, 0, 1));
		expect(parsed?.end).toEqual(new Date(2024, 2, 1));
	});

	it("relit une période encore en cours", () => {
		const parsed = parsePeriodeCv("De mai 2022 à aujourd'hui");
		expect(parsed?.start).toEqual(new Date(2022, 4, 1));
		expect(parsed?.end).toBe("aujourd'hui");
	});

	it("accepte l'apostrophe typographique", () => {
		expect(parsePeriodeCv("De mai 2022 à aujourd’hui")?.end).toBe("aujourd'hui");
	});

	it("relit tous les mois produits par dateToStringMonthYear", () => {
		for (let month = 0; month < 12; month++) {
			const date = new Date(2021, month, 1);
			const label = `De ${dateToStringMonthYear(date)} à ${dateToStringMonthYear(date)}`;
			const parsed = parsePeriodeCv(label);
			expect(parsed?.start).toEqual(date);
			expect(parsed?.end).toEqual(date);
		}
	});

	it("retourne null pour une saisie libre ou vide", () => {
		expect(parsePeriodeCv("")).toBeNull();
		expect(parsePeriodeCv(null)).toBeNull();
		expect(parsePeriodeCv("2019 - 2021")).toBeNull();
		expect(parsePeriodeCv("De foo 2020 à bar 2021")).toBeNull();
	});
});
