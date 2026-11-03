import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bindCvFormHistoryCommit } from "../../../src/features/cv-editor/utils/cvFormHistoryCommit";
import {
	isSectionTitlePath,
	parseItemSettingsPath,
	syncItemSettingsProp,
	syncSectionTitleProp,
} from "../../../src/features/cv-editor/utils/utilsCv/syncModif";

type SetValue = Parameters<typeof syncSectionTitleProp>[0];
type GetValues = Parameters<typeof syncItemSettingsProp>[0];

describe("syncModif", () => {
	let commit: ReturnType<typeof vi.fn<() => void>>;
	let setValue: ReturnType<typeof vi.fn>;
	const asSet = () => setValue as unknown as SetValue;

	beforeEach(() => {
		commit = vi.fn<() => void>();
		setValue = vi.fn();
		bindCvFormHistoryCommit(commit);
	});

	afterEach(() => {
		bindCvFormHistoryCommit(null);
	});

	describe("isSectionTitlePath", () => {
		it.each([
			"datas.description.settings.title",
			"datas.experience.settings.title",
			"datas.skillGroup.settings.title",
			"datas.competenceGroup.settings.title",
			"datas.tagGroup.settings.title",
			"datas.volunteering.settings.title",
		])("%s est un titre de section", (path) => {
			expect(isSectionTitlePath(path)).toBe(true);
		});

		it.each([
			"datas.experience.settings.company",
			"datas.experience.content.0.content.settings.title",
			"datas.header.settings.title",
			"datas.experience.settings.title.colorSelect",
			"experience.settings.title",
			"",
		])("%j n'est pas un titre de section", (path) => {
			expect(isSectionTitlePath(path)).toBe(false);
		});
	});

	describe("parseItemSettingsPath", () => {
		it("extrait section, index et champ", () => {
			expect(parseItemSettingsPath("datas.experience.content.3.content.settings.company")).toEqual({
				section: "experience",
				index: 3,
				leaf: "company",
			});
		});

		it("index à plusieurs chiffres converti en nombre", () => {
			expect(parseItemSettingsPath("datas.project.content.12.content.settings.title")).toEqual({
				section: "project",
				index: 12,
				leaf: "title",
			});
		});

		it.each([
			"",
			"datas.experience.settings.title",
			"datas.experience.content.0.content.settings",
			"datas.experience.content.x.content.settings.title",
			"datas.experience.content.0.content.settings.title.colorSelect",
			"datas.experience.content.0.content.title",
			"prefix.datas.experience.content.0.content.settings.title",
			"datas.experience.content.0.content.settings.title.",
		])("chemin non reconnu → null (%j)", (path) => {
			expect(parseItemSettingsPath(path)).toBeNull();
		});
	});

	describe("syncSectionTitleProp", () => {
		it("applique la valeur aux 20 titres de section, marqués modifiés", () => {
			syncSectionTitleProp(asSet(), "colorSelect", "primaryColor");

			expect(setValue).toHaveBeenCalledTimes(20);
			expect(setValue).toHaveBeenCalledWith(
				"datas.experience.settings.title.colorSelect",
				"primaryColor",
				{ shouldDirty: true },
			);
			expect(setValue).toHaveBeenCalledWith(
				"datas.volunteering.settings.title.colorSelect",
				"primaryColor",
				{ shouldDirty: true },
			);
		});

		it("n'écrit que dans des chemins de titre de section", () => {
			syncSectionTitleProp(asSet(), "sizeSelect", "lg");

			const paths = setValue.mock.calls.map(([p]) => p as string);
			expect(new Set(paths).size).toBe(20);
			for (const p of paths) {
				expect(p).toMatch(/^datas\.\w+\.settings\.title\.sizeSelect$/);
				expect(isSectionTitlePath(p.replace(/\.sizeSelect$/, ""))).toBe(true);
			}
		});

		it.each(["colorSelect", "sizeSelect", "weightSelect", "textAlign"] as const)(
			"propriété %s",
			(prop) => {
				syncSectionTitleProp(asSet(), prop, "x");

				expect(setValue.mock.calls.every(([p]) => (p as string).endsWith(`.${prop}`))).toBe(true);
			},
		);

		it("enregistre l'historique une seule fois, avant les écritures", () => {
			const order: string[] = [];
			commit.mockImplementation(() => order.push("commit"));
			setValue.mockImplementation(() => order.push("set"));

			syncSectionTitleProp(asSet(), "textAlign", "center");

			expect(commit).toHaveBeenCalledTimes(1);
			expect(order[0]).toBe("commit");
			expect(order.filter((o) => o === "set")).toHaveLength(20);
		});

		it("transmet la valeur telle quelle, y compris falsy", () => {
			syncSectionTitleProp(asSet(), "textAlign", undefined);

			expect(setValue.mock.calls.every(([, v]) => v === undefined)).toBe(true);
		});

		it("fonctionne sans historique lié", () => {
			bindCvFormHistoryCommit(null);

			expect(() => syncSectionTitleProp(asSet(), "colorSelect", "black")).not.toThrow();
			expect(setValue).toHaveBeenCalledTimes(20);
		});
	});

	describe("syncItemSettingsProp", () => {
		const path = "datas.experience.content.1.content.settings.company";
		const run = (list: unknown, selectPath = path, value: unknown = "gray") => {
			const getValues = vi.fn().mockReturnValue(list);
			syncItemSettingsProp(
				getValues as unknown as GetValues,
				asSet(),
				selectPath,
				"colorSelect",
				value,
			);
			return getValues;
		};

		it("applique la valeur au même champ de chaque item de la liste", () => {
			const getValues = run([{}, {}, {}]);

			expect(getValues).toHaveBeenCalledWith("datas.experience.content");
			expect(setValue.mock.calls).toEqual([
				[
					"datas.experience.content.0.content.settings.company.colorSelect",
					"gray",
					{ shouldDirty: true },
				],
				[
					"datas.experience.content.1.content.settings.company.colorSelect",
					"gray",
					{ shouldDirty: true },
				],
				[
					"datas.experience.content.2.content.settings.company.colorSelect",
					"gray",
					{ shouldDirty: true },
				],
			]);
		});

		it("s'applique aussi à l'item d'origine et ne dépend pas de son index", () => {
			run([{}, {}], "datas.experience.content.0.content.settings.company");

			expect(setValue).toHaveBeenCalledTimes(2);
		});

		it("enregistre l'historique une seule fois, avant les écritures", () => {
			const order: string[] = [];
			commit.mockImplementation(() => order.push("commit"));
			setValue.mockImplementation(() => order.push("set"));

			run([{}, {}]);

			expect(commit).toHaveBeenCalledTimes(1);
			expect(order).toEqual(["commit", "set", "set"]);
		});

		it("chemin non reconnu : ne lit rien, n'écrit rien, pas d'historique", () => {
			const getValues = run([{}], "datas.experience.settings.title");

			expect(getValues).not.toHaveBeenCalled();
			expect(setValue).not.toHaveBeenCalled();
			expect(commit).not.toHaveBeenCalled();
		});

		it.each([
			["undefined", undefined],
			["null", null],
			["objet", { 0: {} }],
			["chaîne", "x"],
		])("liste absente ou invalide (%s) : aucun effet", (_label, list) => {
			run(list);

			expect(setValue).not.toHaveBeenCalled();
			expect(commit).not.toHaveBeenCalled();
		});

		it("liste vide : historique enregistré mais aucune écriture", () => {
			run([]);

			expect(commit).toHaveBeenCalledTimes(1);
			expect(setValue).not.toHaveBeenCalled();
		});

		it("lit la liste de la section du chemin (autre section)", () => {
			const getValues = run([{}], "datas.project.content.0.content.settings.title");

			expect(getValues).toHaveBeenCalledWith("datas.project.content");
			expect(setValue).toHaveBeenCalledWith(
				"datas.project.content.0.content.settings.title.colorSelect",
				"gray",
				{ shouldDirty: true },
			);
		});
	});
});
