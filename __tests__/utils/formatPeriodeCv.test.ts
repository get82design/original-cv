import { describe, expect, it } from "vitest";
import { formatPeriodeCv, formatYearCv, parsePeriodeCv } from "../../src/utils/date";

const start = new Date(2020, 0, 1, 12);
const end = new Date(2022, 5, 1, 12);

describe("formatPeriodeCv", () => {
	it("début et fin, début seul, rien", () => {
		expect(formatPeriodeCv(start, end)).toBe("De janv 2020 à juin 2022");
		expect(formatPeriodeCv(start, null)).toBe("De janv 2020 à aujourd'hui");
		expect(formatPeriodeCv(start, start)).toBe("janv 2020");
		expect(formatPeriodeCv(undefined, null)).toBe("");
	});

	it("est relue par le sélecteur de période", () => {
		const parsed = parsePeriodeCv(formatPeriodeCv(start, end));
		expect(parsed?.start.getFullYear()).toBe(2020);
		expect(parsed?.end).toEqual(new Date(2022, 5, 1));
	});
});

describe("formatYearCv", () => {
	it("année de fin, sinon de début, sinon vide", () => {
		expect(formatYearCv(start, end)).toBe("2022");
		expect(formatYearCv(start, null)).toBe("2020");
		expect(formatYearCv(null, undefined)).toBe("");
	});
});
