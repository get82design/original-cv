import { describe, expect, it } from "vitest";
import type { CvModulesInput } from "@/services/schemas/cvSave.schema";
import {
	canMoveSectionToColumn,
	moveItemInList,
	moveSectionToColumn,
	moveSectionWithinColumn,
	sectionIdToType,
} from "@/features/cv-editor/utils/cvSectionMove";

const mod = (type: string, column: number, order: number) =>
	({ type, column, order, isActive: true, settings: {} }) as unknown as CvModulesInput;

describe("sectionIdToType", () => {
	it("retire le préfixe section-", () => {
		expect(sectionIdToType("section-education")).toBe("education");
	});
});

describe("moveSectionWithinColumn", () => {
	const modules = [mod("experience", 1, 1), mod("education", 1, 2), mod("language", 0, 1)];
	const columns = [["language"], ["experience", "education"]];

	it("descend une section et renumérote la colonne", () => {
		const next = moveSectionWithinColumn(modules, columns, "experience", 1);
		expect(next?.find((m) => m.type === "experience")?.order).toBe(2);
		expect(next?.find((m) => m.type === "education")?.order).toBe(1);
		expect(next?.find((m) => m.type === "language")?.order).toBe(1);
	});

	it("monte une section", () => {
		const next = moveSectionWithinColumn(modules, columns, "education", -1);
		expect(next?.find((m) => m.type === "education")?.order).toBe(1);
	});

	it("refuse en bout de colonne ou pour une section inconnue", () => {
		expect(moveSectionWithinColumn(modules, columns, "experience", -1)).toBeNull();
		expect(moveSectionWithinColumn(modules, columns, "education", 1)).toBeNull();
		expect(moveSectionWithinColumn(modules, columns, "unknown", 1)).toBeNull();
	});
});

describe("moveSectionToColumn", () => {
	const modules = [
		mod("experience", 1, 1),
		mod("language", 0, 1),
		mod("passion", 1, 2),
		mod("education", 1, 3),
	];
	const columns = [["language"], ["experience", "passion", "education"]];

	it("autorise un type compatible sidebar et le place en fin de colonne", () => {
		const next = moveSectionToColumn(modules, columns, "passion", 0, [0]);
		expect(next?.find((m) => m.type === "passion")).toMatchObject({ column: 0, order: 2 });
		// la colonne d'origine est renumérotée
		expect(next?.find((m) => m.type === "education")).toMatchObject({ column: 1, order: 2 });
	});

	it("remet les contenus sur 1 colonne en sidebar", () => {
		const withSettings = modules.map((m) =>
			m.type === "passion" ? ({ ...m, settings: { content: { columns: 2 } } } as CvModulesInput) : m,
		);
		const next = moveSectionToColumn(withSettings, columns, "passion", 0, [0]);
		const settings = next?.find((m) => m.type === "passion")?.settings as {
			content: { columns: number };
		};
		expect(settings.content.columns).toBe(1);
	});

	it("refuse un type interdit en sidebar", () => {
		expect(moveSectionToColumn(modules, columns, "experience", 0, [0])).toBeNull();
		expect(canMoveSectionToColumn("experience", 0, [0])).toBe(false);
		expect(canMoveSectionToColumn("experience", 0, [])).toBe(true);
	});

	it("refuse la même colonne ou une colonne inexistante", () => {
		expect(moveSectionToColumn(modules, columns, "experience", 1, [0])).toBeNull();
		expect(moveSectionToColumn(modules, columns, "experience", 2, [0])).toBeNull();
	});
});

describe("moveItemInList", () => {
	const list = [
		{ clientKey: "a", order: 1 },
		{ clientKey: "b", order: 2 },
		{ clientKey: "c", order: 3 },
	];

	it("descend un élément et renumérote", () => {
		expect(moveItemInList(list, "a", 1)).toEqual([
			{ clientKey: "b", order: 1 },
			{ clientKey: "a", order: 2 },
			{ clientKey: "c", order: 3 },
		]);
	});

	it("monte un élément", () => {
		expect(moveItemInList(list, "c", -1)?.map((i) => i.clientKey)).toEqual(["a", "c", "b"]);
	});

	it("refuse en bout de liste ou pour une clé inconnue", () => {
		expect(moveItemInList(list, "a", -1)).toBeNull();
		expect(moveItemInList(list, "c", 1)).toBeNull();
		expect(moveItemInList(list, "z", 1)).toBeNull();
	});
});
