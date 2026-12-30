import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
	cvPersonName,
	syncHeaderName,
	TWO_FIELD_NAME_HEADERS,
} from "../../../src/features/cv-editor/utils/cvPersonName";
import type { CvFormValues } from "../../../src/services/schemas/cvSave.schema";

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

const ONE_FIELD = "HeaderOne";
const TWO_FIELDS = "HeaderThree";

function sync(sectionHeader: string | undefined, header: Record<string, string>) {
	const cv = {
		datas: { header },
		...(sectionHeader
			? { layoutGeneral: { defaultStyles: { components: { sectionHeader } } } }
			: {}),
	} as unknown as CvFormValues;
	const { title, prenom, nom } = syncHeaderName(cv).datas?.header ?? {};
	return { title, prenom, nom };
}

describe("syncHeaderName", () => {
	it.each([
		["nom complet", "Ada Lovelace", "Ada", "Lovelace"],
		["nom en plusieurs mots", "Vincent  van Gogh", "Vincent", "van Gogh"],
		["un seul mot", "Ada", "Ada", ""],
	])("champ unique → deux champs : %s", (_label, title, prenom, nom) => {
		expect(sync(ONE_FIELD, { title })).toMatchObject({ prenom, nom });
		expect(sync(undefined, { title })).toMatchObject({ prenom, nom });
	});

	it("champ unique modifié : remplace l'ancien nom et respecte un prénom composé", () => {
		const old = { prenom: "Jean Pierre", nom: "Martin" };
		expect(sync(ONE_FIELD, { ...old, title: "Ada Lovelace" })).toEqual({
			title: "Ada Lovelace",
			prenom: "Ada",
			nom: "Lovelace",
		});
		expect(sync(ONE_FIELD, { ...old, title: "Jean Pierre Dupont" })).toMatchObject({
			prenom: "Jean Pierre",
			nom: "Dupont",
		});
		expect(sync(ONE_FIELD, { ...old, title: "Marie Anne Martin" })).toMatchObject({
			prenom: "Marie Anne",
			nom: "Martin",
		});
	});

	it("deux champs → champ unique", () => {
		const header = { prenom: "Ada", nom: "Byron", title: "Ada Lovelace" };
		expect(sync(TWO_FIELDS, header).title).toBe("Ada Byron");
	});

	it("un champ affiché vide n'efface pas le nom connu", () => {
		expect(sync(TWO_FIELDS, { title: "Ada Lovelace" })).toMatchObject({
			title: "Ada Lovelace",
			prenom: "Ada",
			nom: "Lovelace",
		});
		expect(sync(ONE_FIELD, { title: "", prenom: "Ada", nom: "Lovelace" }).title).toBe(
			"Ada Lovelace",
		);
	});

	it("rend le même objet si tout est déjà aligné ou sans en-tête", () => {
		const aligned = {
			datas: { header: { title: "Ada Lovelace", prenom: "Ada", nom: "Lovelace" } },
		} as unknown as CvFormValues;
		expect(syncHeaderName(aligned)).toBe(aligned);
		const empty = {} as CvFormValues;
		expect(syncHeaderName(empty)).toBe(empty);
	});

	it("TWO_FIELD_NAME_HEADERS correspond aux en-têtes qui affichent le prénom", () => {
		const dir = join(process.cwd(), "src/features/cv-editor/component/template/components/headers");
		const found = readdirSync(dir)
			.filter((f) => f.endsWith(".tsx"))
			.filter((f) => readFileSync(join(dir, f), "utf8").includes("FieldNameHeader.prenom"))
			.map((f) => f.replace(".tsx", ""));
		expect(found.sort()).toEqual([...TWO_FIELD_NAME_HEADERS].sort());
	});
});
