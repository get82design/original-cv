import { describe, expect, it } from "vitest";

import { validationSchema } from "../../../src/features/profile/form/validation-schema";

const base = { firstName: "Ada", lastName: "Lovelace" };

function issues(input: Record<string, unknown>) {
	const res = validationSchema.safeParse({ ...base, ...input });
	if (res.success) return [];
	return res.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
}

describe("profile validationSchema", () => {
	it("accepte un profil minimal et applique les défauts", () => {
		const res = validationSchema.safeParse(base);

		expect(res.success).toBe(true);
		if (res.success) {
			expect(res.data.drivingLicenses).toEqual([]);
			expect(res.data.hasVehicle).toBe(false);
		}
	});

	it("exige le prénom et le nom", () => {
		const res = validationSchema.safeParse({ firstName: "", lastName: "" });

		expect(res.success).toBe(false);
		if (!res.success) {
			const msgs = res.error.issues.map((i) => i.message);
			expect(msgs).toContain("Le prénom est requis");
			expect(msgs).toContain("Le nom est requis");
		}
	});

	it("profil jamais rempli ou espaces seuls : messages en français", () => {
		for (const input of [{}, { firstName: "  ", lastName: "  " }]) {
			const res = validationSchema.safeParse(input);
			expect(res.error?.issues.map((i) => i.message)).toEqual([
				"Le prénom est requis",
				"Le nom est requis",
			]);
		}
	});

	it("email : vide accepté, invalide refusé en français", () => {
		const check = (email: unknown) =>
			validationSchema
				.safeParse({ firstName: "Ada", lastName: "Lovelace", email })
				.error?.issues.map((i) => i.message) ?? [];
		for (const email of [undefined, null, "", "ada@test.fr"]) expect(check(email)).toEqual([]);
		expect(check("ada@")).toEqual(["L’adresse email n’est pas valide"]);
	});

	it("conserve les champs inconnus (passthrough)", () => {
		const res = validationSchema.safeParse({ ...base, extra: "x" });

		expect(res.success).toBe(true);
		if (res.success) expect((res.data as Record<string, unknown>).extra).toBe("x");
	});

	it("accepte birthDate null ou absente", () => {
		expect(validationSchema.safeParse({ ...base, birthDate: null }).success).toBe(true);
		expect(validationSchema.safeParse({ ...base, birthDate: "1990-01-01" }).success).toBe(true);
	});

	it("rejette un permis de conduire inconnu", () => {
		expect(validationSchema.safeParse({ ...base, drivingLicenses: ["ZZZ"] }).success).toBe(false);
	});

	it.each([
		["experiences", { company: "ACME" }, "Le titre est requis"],
		["strengths", { description: "d" }, "Le titre est requis"],
		["formations", { organismeFormation: "Org" }, "Le nom de la formation est requis"],
		["projects", { description: "d" }, "Le nom du projet est requis"],
		["publications", { description: "d" }, "Le titre est requis"],
		["achievements", { description: "d" }, "Le nom de la réalisation est requis"],
		["volunteerings", { description: "d" }, "Le nom de la volontariat est requis"],
		["educations", { school: "Univ" }, "Le diplôme est requis"],
		["certifications", { organismeCertification: "Org" }, "Le nom de la certification est requis"],
	])("%s : titre requis dès que l'entrée n'est pas vide", (key, content, message) => {
		expect(issues({ [key]: [{ content }] })).toEqual([{ path: `${key}.0.content.title`, message }]);
	});

	it.each([
		"experiences",
		"strengths",
		"stats",
		"formations",
		"projects",
		"publications",
		"achievements",
		"volunteerings",
		"educations",
		"languages",
		"passions",
		"prizes",
		"certifications",
		"socialMedias",
		"expertises",
	])("%s : une entrée vide est ignorée", (key) => {
		expect(issues({ [key]: [{ content: {} }] })).toEqual([]);
	});

	it("n'indexe que l'entrée invalide", () => {
		const res = issues({
			experiences: [{ content: { title: "Dev", company: "ACME" } }, { content: { company: "X" } }],
		});

		expect(res).toEqual([{ path: "experiences.1.content.title", message: "Le titre est requis" }]);
	});

	it("accepte une entrée complète", () => {
		expect(issues({ experiences: [{ content: { title: "Dev", company: "ACME" } }] })).toEqual([]);
	});

	it("stats : exige libellé et valeur quand l'un des deux est rempli", () => {
		expect(issues({ stats: [{ content: { label: "Clients" } }] })).toEqual([
			{ path: "stats.0.content.value", message: "La valeur est requise" },
		]);
		expect(issues({ stats: [{ content: { value: "120" } }] })).toEqual([
			{ path: "stats.0.content.label", message: "Le libellé est requis" },
		]);
		expect(issues({ stats: [{ content: { label: "Clients", value: "120" } }] })).toEqual([]);
	});

	it("socialMedias : exige réseau et nom d'utilisateur", () => {
		expect(issues({ socialMedias: [{ content: { socialNetwork: "LinkedIn" } }] })).toEqual([
			{ path: "socialMedias.0.content.username", message: "Le nom d'utilisateur est requis" },
		]);
		expect(issues({ socialMedias: [{ content: { username: "ada" } }] })).toEqual([
			{ path: "socialMedias.0.content.socialNetwork", message: "Le réseau social est requis" },
		]);
	});

	it("traite un titre d'espaces comme vide", () => {
		expect(issues({ experiences: [{ content: { title: "   ", company: "ACME" } }] })).toEqual([
			{ path: "experiences.0.content.title", message: "Le titre est requis" },
		]);
		// passion : un titre d'espaces rend l'entrée « vide », donc ignorée
		expect(issues({ passions: [{ content: { title: "  " } }] })).toEqual([]);
	});

	it("accepte les groupes (skills, compétences, tags) sans exigence de titre", () => {
		expect(
			issues({
				skillGroups: [{ content: { skills: [{ content: { name: "TS" } }] } }],
				competenceGroups: [{ content: { competences: [{ content: { name: "Lead" } }] } }],
				tagGroups: [{ content: { tags: [{ content: { name: "Remote" } }] } }],
			}),
		).toEqual([]);
	});
});
