import { describe, expect, it } from "vitest";
import { buildItemUse } from "@/features/cv-editor/component/kit-dnd/shared/SectionCatalog";
import { modulesForAddMenu, modulesForColumns } from "@/features/cv-editor/utils/headerDescription";

const modules = [
	{ type: "description", order: 1, isActive: true, column: 1 },
	{ type: "experience", order: 2, isActive: true, column: 1 },
	{ type: "language", order: 1, isActive: true, column: 0 },
	{ type: "project", order: 3, isActive: false, column: 1 },
];

describe("modulesForColumns", () => {
	it("description dans le header : la section description est retirée", () => {
		expect(modulesForColumns(modules, true).map((m) => m.type)).toEqual([
			"experience",
			"language",
			"project",
		]);
	});

	it("sinon : rien n'est retiré (undefined / false / null)", () => {
		for (const flag of [false, undefined, null]) {
			expect(modulesForColumns(modules, flag)).toHaveLength(4);
		}
	});
});

describe("modulesForAddMenu", () => {
	const withInactiveDescription = [
		{ type: "description", isActive: false },
		{ type: "project", isActive: false },
		{ type: "experience", isActive: true },
	];

	it("propose les modules inactifs", () => {
		expect(modulesForAddMenu(withInactiveDescription, false).map((m) => m.type)).toEqual([
			"description",
			"project",
		]);
	});

	it("description dans le header : elle n'est pas proposée à l'ajout", () => {
		expect(modulesForAddMenu(withInactiveDescription, true).map((m) => m.type)).toEqual([
			"project",
		]);
	});
});

describe("buildItemUse — description dans le header", () => {
	it("sans l'option : la description active est rendue dans sa colonne", () => {
		const items = buildItemUse(modules, null, 1);
		expect(items.map((i) => i.id)).toEqual(["section-description", "section-experience"]);
	});

	it("avec descriptionInHeader : jamais rendue, même si le module est actif", () => {
		const items = buildItemUse(modules, null, 1, { descriptionInHeader: true });
		expect(items.map((i) => i.id)).toEqual(["section-experience"]);
	});

	it("les autres sections et colonnes ne changent pas", () => {
		const items = buildItemUse(modules, null, 0, { descriptionInHeader: true });
		expect(items.map((i) => i.id)).toEqual(["section-language"]);
	});
});
