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

	it.each([
		["01/2020 - 06/2022", new Date(2020, 0, 1), new Date(2022, 5, 1)],
		["Janvier 2020 – Juin 2022", new Date(2020, 0, 1), new Date(2022, 5, 1)],
		["févr. 2019 à août 2021", new Date(2019, 1, 1), new Date(2021, 7, 1)],
		["2019 - 2021", new Date(2019, 0, 1), new Date(2021, 11, 1)],
		["mars 2024", new Date(2024, 2, 1), new Date(2024, 2, 1)],
		["Depuis mai 2022", new Date(2022, 4, 1), null],
		["De mai 2022", new Date(2022, 4, 1), null],
		["mai 2022 à présent", new Date(2022, 4, 1), "aujourd'hui"],
		["2020 - en cours", new Date(2020, 0, 1), "aujourd'hui"],
	])("relit la saisie à la main « %s »", (label, start, end) => {
		expect(parsePeriodeCv(label)).toEqual({ start, end });
	});

	it("retourne null pour un texte vide ou incompris", () => {
		expect(parsePeriodeCv("")).toBeNull();
		expect(parsePeriodeCv(null)).toBeNull();
		expect(parsePeriodeCv("été 2019")).toBeNull();
		expect(parsePeriodeCv("13/2020")).toBeNull();
		expect(parsePeriodeCv("2018 - 2019 - 2020")).toBeNull();
		expect(parsePeriodeCv("De mai 2022 à demain")).toBeNull();
		expect(parsePeriodeCv("De foo 2020 à bar 2021")).toBeNull();
	});
});
