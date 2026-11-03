import { describe, expect, it } from "vitest";

import {
	dataFieldContent,
	moduleField,
} from "../../../src/features/cv-editor/utils/fields/moduleField";

const modules = [{ type: "header" }, { type: "experience" }, { type: "skill" }];

describe("moduleField", () => {
	it("renvoie le chemin du module seul", () => {
		expect(moduleField(modules, "experience")).toBe("modules.1");
		expect(moduleField(modules, "header")).toBe("modules.0");
	});

	it("ajoute un champ", () => {
		expect(moduleField(modules, "skill", "title")).toBe("modules.2.title");
	});

	it("ajoute un second niveau de champ", () => {
		expect(moduleField(modules, "skill", "settings", "title")).toBe("modules.2.settings.title");
	});

	it("ignore fieldTwo quand field est absent", () => {
		expect(moduleField(modules, "skill", undefined, "title")).toBe("modules.2");
	});

	it("undefined quand le module est absent", () => {
		expect(moduleField(modules, "stat")).toBeUndefined();
		expect(moduleField([], "experience", "title")).toBeUndefined();
	});

	it("prend le premier module en cas de doublon", () => {
		expect(moduleField([{ type: "a" }, { type: "a" }], "a")).toBe("modules.0");
	});
});

describe("dataFieldContent", () => {
	it("construit le chemin d'un item", () => {
		expect(dataFieldContent("datas.experience.content", 2)).toBe("datas.experience.content.2");
	});

	it("construit le chemin d'un champ d'item", () => {
		expect(dataFieldContent("datas.experience.content", 0, "content.title")).toBe(
			"datas.experience.content.0.content.title",
		);
	});
});
