import { describe, expect, it } from "vitest";
import { createAchievementSchema } from "../../../src/services/schemas/achievement.schema";
import { profileSaveSchema } from "../../../src/services/schemas/profileSave.schema";

const cvYear = (year?: unknown) =>
	createAchievementSchema.safeParse({
		title: "Prix",
		order: 1,
		...(year === undefined ? {} : { year }),
	});
const profileYear = (year: unknown) =>
	profileSaveSchema.shape.achievements.safeParse([
		{ clientKey: "a", order: 1, content: { title: "Prix", year } },
	]);

describe("année d'une réalisation", () => {
	it.each([
		["texte du champ", "2024", 2024],
		["nombre", 2024, 2024],
		["champ vidé", "", undefined],
		["absente", undefined, undefined],
	])("CV : %s", (_label, year, expected) => {
		const res = cvYear(year);
		expect(res.success).toBe(true);
		expect(res.data?.year).toBe(expected);
	});

	it.each([
		["texte du champ", "2024", 2024],
		["nombre", 2024, 2024],
		["champ vidé", "", undefined],
		["null venu de la base", null, null],
	])("profil : %s", (_label, year, expected) => {
		const res = profileYear(year);
		expect(res.success).toBe(true);
		expect(res.data?.[0]?.content.year).toBe(expected);
	});

	it.each(["abc", "20,5", 20.5])("refuse %s", (year) => {
		expect(cvYear(year).success).toBe(false);
		expect(profileYear(year).success).toBe(false);
	});
});
