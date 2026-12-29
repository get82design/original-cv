import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { profileSaveSchema } from "../../../src/services/schemas/profileSave.schema";

/**
 * Un nom de champ mal orthographié ne lève aucune erreur : Zod retire la valeur et le profil
 * s'enregistre sans elle. On vérifie donc la racine de chaque champ de liste.
 */
describe("noms de champs du profil", () => {
	const root = path.resolve(__dirname, "../../../src/features/profile/compo");
	const names = readdirSync(root, { recursive: true, encoding: "utf8" })
		.filter((f) => f.endsWith(".tsx"))
		.flatMap((file) =>
			[...readFileSync(path.join(root, file), "utf8").matchAll(/[nN]ame=\{`(\w+)\.\$\{/g)].map(
				(m) => [m[1] as string, file] as const,
			),
		);

	it("trouve les champs à vérifier", () => {
		expect(names.length).toBeGreaterThan(20);
	});

	it("existent tous dans le schéma d'enregistrement", () => {
		const known = Object.keys(profileSaveSchema.shape);
		expect(names.filter(([name]) => !known.includes(name))).toEqual([]);
	});
});
