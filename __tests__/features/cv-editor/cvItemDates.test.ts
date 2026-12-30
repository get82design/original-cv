import { describe, expect, it } from "vitest";
import { cvValidationSchema } from "../../../src/features/cv-editor/component/form/validationSchema";
import { mapFormToSaveInput } from "../../../src/features/cv-editor/mapCvToSaveInput";
import {
	datesFromPeriode,
	datesFromPublication,
	datesFromYear,
	datesToSave,
	hasNoDates,
} from "../../../src/features/cv-editor/utils/cvItemDates";
import type { CvFormValues } from "../../../src/services/schemas/cvSave.schema";
import { formatPeriodeCv, formatYearCv } from "../../../src/utils/date";

const start = new Date(2020, 0, 15);
const end = new Date(2022, 5, 20);

const SECTIONS = [
	["experience", "periode"],
	["project", "periode"],
	["volunteering", "periode"],
	["formation", "periode"],
	["publication", "periode"],
	["education", "year"],
] as const;

/** CV d'un seul élément, avec le texte affiché `text` dans la section demandée. */
function form(section: string, key: string, text: unknown, over: object = {}) {
	return {
		templateId: "t",
		title: "CV",
		modules: [{ type: section, isActive: true, order: 1, column: 0, title: section }],
		datas: {
			[section]: {
				content: [
					{
						clientKey: "a",
						order: 1,
						content: {
							title: "Titre",
							company: "Société",
							organisation: "Asso",
							school: "École",
							degree: "",
							start,
							end,
							[key]: text,
							settings: { withPeriode: true, withYear: true },
							...over,
						},
					},
				],
			},
		},
	} as unknown as CvFormValues;
}

function save(cv: CvFormValues, section: string) {
	const datas = mapFormToSaveInput(cv).datas as unknown as Record<
		string,
		{ content: { content: { start: Date; end: Date | null; settings: Record<string, boolean> } }[] }
	>;
	const content = datas[section]?.content[0]?.content;
	if (!content) throw new Error("élément absent");
	return content;
}

const messages = (cv: CvFormValues) => {
	const result = cvValidationSchema.safeParse(cv);
	return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe("période ou année modifiée puis enregistrée", () => {
	it.each(SECTIONS)("%s : la nouvelle valeur est enregistrée", (section, key) => {
		const text = key === "year" ? "2018" : "De févr 2019 à mars 2021";
		const saved = save(form(section, key, text), section);

		const shown =
			key === "year"
				? formatYearCv(saved.start, saved.end)
				: formatPeriodeCv(saved.start, saved.end);
		expect(shown).toBe(text);
	});

	it.each(SECTIONS)("%s : sans modification, les dates exactes restent", (section, key) => {
		const text = key === "year" ? "2022" : "De janv 2020 à juin 2022";
		const saved = save(form(section, key, text), section);
		expect(saved.start).toEqual(start);
		expect(saved.end).toEqual(end);
		expect(hasNoDates(saved.settings)).toBe(false);
	});

	it.each(SECTIONS)(
		"%s : sans texte (jamais saisi ou effacé), enregistré comme vide",
		(section, key) => {
			for (const value of [undefined, "", null]) {
				const saved = save(form(section, key, value), section);
				expect(hasNoDates(saved.settings)).toBe(true);
				expect(saved.settings).toMatchObject({ withPeriode: true, withYear: true });
				expect(saved.start).toEqual(start);
			}
		},
	);

	it.each(SECTIONS)(
		"%s : l'indicateur « vide » disparaît dès qu'un texte est saisi",
		(section, key) => {
			const text = key === "year" ? "2018" : "mars 2021";
			// Cas d'un nouvel élément qui recopie les réglages d'un élément vide
			const cv = form(section, key, text, { settings: { withoutDates: true } });
			expect(hasNoDates(save(cv, section).settings)).toBe(false);
		},
	);

	it.each(SECTIONS)(
		"%s : texte incompris, enregistrement refusé avec un message",
		(section, key) => {
			expect(messages(form(section, key, "bientôt"))).toEqual([
				expect.stringContaining("non reconnue : « bientôt »"),
			]);
			expect(messages(form(section, key, key === "year" ? "2021" : "2019 - 2021"))).toEqual([]);
		},
	);

	it("section masquée : un texte incompris ne bloque pas et garde les dates", () => {
		const cv = form("experience", "periode", "bientôt");
		cv.modules = [];
		expect(messages(cv)).toEqual([]);
		expect(save(cv, "experience").start).toEqual(start);
	});
});

describe("datesFromPeriode", () => {
	it("« à aujourd'hui » retire la date de fin et reste affiché", () => {
		const result = datesFromPeriode({ start, end, periode: "De mai 2022 à aujourd'hui" });
		expect(result).toMatchObject({ ok: true, dates: { end: null } });
		if (result.ok) {
			expect(formatPeriodeCv(result.dates.start, result.dates.end)).toBe(
				"De mai 2022 à aujourd'hui",
			);
		}
	});

	it("refuse une fin avant le début", () => {
		expect(datesFromPeriode({ start, end, periode: "mars 2022 à janv 2020" })).toMatchObject({
			ok: false,
			message: expect.stringContaining("avant de commencer"),
		});
	});

	it("dates en texte (JSON) acceptées, réglages absents ignorés", () => {
		const content = { start: "2020-01-15T12:00:00.000Z", end: null, periode: "" };
		const saved = datesToSave(content, datesFromPeriode(content));
		expect(saved).toEqual({ start: new Date(content.start), end: null });
	});
});

describe("datesFromPublication", () => {
	it("date unique : enregistrée comme telle, sans fin ajoutée si rien ne change", () => {
		expect(datesFromPublication({ start, end: null, periode: "janv 2020" })).toMatchObject({
			dates: { start, end: null },
		});
		const result = datesFromPublication({ start, end: null, periode: "mars 2021" });
		if (!result.ok) throw new Error(result.message);
		expect(formatPeriodeCv(result.dates.start, result.dates.end)).toBe("mars 2021");
	});
});

describe("datesFromYear", () => {
	it("sans fin : change l'année de début", () => {
		const result = datesFromYear({ start, end: null, year: "2018" });
		expect(result).toMatchObject({ dates: { start: new Date(2018, 0, 15), end: null } });
	});

	it("fin ramenée avant le début : le début suit", () => {
		const result = datesFromYear({ start, end, year: "2015" });
		if (!result.ok) throw new Error(result.message);
		expect(result.dates.end?.getFullYear()).toBe(2015);
		expect(result.dates.start.getTime()).toBeLessThanOrEqual(result.dates.end?.getTime() ?? 0);
	});

	it("refuse une année incomplète", () => {
		expect(datesFromYear({ start, end, year: "20" })).toMatchObject({ ok: false });
	});
});
