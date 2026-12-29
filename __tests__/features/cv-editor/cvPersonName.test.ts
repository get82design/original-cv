import { describe, expect, it } from "vitest";
import { cvPersonName } from "../../../src/features/cv-editor/utils/cvPersonName";

describe("cvPersonName", () => {
	it.each([
		["prénom et nom", { prenom: " Ada ", nom: "Lovelace", title: "Autre" }, "Ada Lovelace"],
		["champ unique", { title: "  Ada Lovelace " }, "Ada Lovelace"],
		["prénom seul", { prenom: "Ada" }, ""],
		["rien", {}, ""],
		["en-tête absent", undefined, ""],
	])("%s", (_label, header, expected) => {
		expect(cvPersonName(header)).toBe(expected);
	});
});
