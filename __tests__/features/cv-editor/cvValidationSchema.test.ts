import { describe, expect, it } from "vitest";

import { cvValidationSchema } from "../../../src/features/cv-editor/component/form/validationSchema";

type Datas = Record<string, unknown>;

function cv(over: { modules?: unknown[]; datas?: Datas; title?: string; templateId?: string }) {
	return {
		templateId: "tpl-1",
		title: "Mon CV",
		...over,
	};
}

function active(...types: string[]) {
	return types.map((type) => ({ type, isActive: true }));
}

function issues(input: unknown) {
	const res = cvValidationSchema.safeParse(input);
	if (res.success) return [];
	return res.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
}

describe("cvValidationSchema", () => {
	it("accepte un CV minimal", () => {
		expect(issues(cv({}))).toEqual([]);
	});

	it("exige un templateId non vide", () => {
		expect(issues(cv({ templateId: "" }))).toHaveLength(1);
	});

	describe("titre du CV", () => {
		it("exige un titre ou, à défaut, nom + prénom", () => {
			expect(issues(cv({ title: "  " }))).toEqual([
				{ path: "title", message: "Le titre du CV est requis (nom et prénom)" },
			]);
			expect(issues(cv({ title: "  ", datas: { header: { prenom: "Ada" } } }))).toHaveLength(1);
			expect(issues(cv({ title: "  ", datas: { header: { nom: "Lovelace" } } }))).toHaveLength(1);
		});

		it("accepte le champ unique « Votre nom » (Oslo et la plupart des modèles)", () => {
			expect(issues(cv({ title: "", datas: { header: { title: "Ada Lovelace" } } }))).toEqual([]);
			expect(issues(cv({ title: "", datas: { header: { title: "  " } } }))).toHaveLength(1);
		});

		it("accepte nom + prénom sans titre", () => {
			expect(
				issues(cv({ title: "", datas: { header: { prenom: "Ada", nom: "Lovelace" } } })),
			).toEqual([]);
		});
	});

	describe("modules inactifs", () => {
		it("ignore la validation d'une section absente de modules", () => {
			expect(
				issues(cv({ datas: { experience: { content: [{ content: { company: "X" } }] } } })),
			).toEqual([]);
		});

		it("ignore un module explicitement désactivé", () => {
			expect(
				issues(
					cv({
						modules: [{ type: "experience", isActive: false }],
						datas: { experience: { content: [{ content: { company: "X" } }] } },
					}),
				),
			).toEqual([]);
		});

		it("valide un module dont isActive n'est pas renseigné", () => {
			expect(
				issues(
					cv({
						modules: [{ type: "experience" }],
						datas: { experience: { content: [{ content: { company: "X" } }] } },
					}),
				),
			).toHaveLength(1);
		});
	});

	describe("sections en liste", () => {
		it("experience : titre et entreprise requis", () => {
			const res = issues(
				cv({
					modules: active("experience"),
					datas: { experience: { content: [{ content: { description: "d" } }] } },
				}),
			);

			expect(res).toEqual([
				{ path: "datas.experience.content.0.content.title", message: "Le titre est requis" },
				{
					path: "datas.experience.content.0.content.company",
					message: "L'entreprise est requise",
				},
			]);
		});

		it("experience : indexe uniquement l'entrée invalide et ignore les vides", () => {
			const res = issues(
				cv({
					modules: active("experience"),
					datas: {
						experience: {
							content: [
								{ content: { title: "Dev", company: "ACME" } },
								{ content: {} },
								{ content: { title: "Lead" } },
							],
						},
					},
				}),
			);

			expect(res).toEqual([
				{
					path: "datas.experience.content.2.content.company",
					message: "L'entreprise est requise",
				},
			]);
		});

		it("education : établissement requis", () => {
			expect(
				issues(
					cv({
						modules: active("education"),
						datas: { education: { content: [{ content: { title: "Master" } }] } },
					}),
				),
			).toEqual([
				{
					path: "datas.education.content.0.content.school",
					message: "L'établissement est requis",
				},
			]);
		});

		it("socialMedia : nom d'utilisateur requis", () => {
			expect(
				issues(
					cv({
						modules: active("socialMedia"),
						datas: { socialMedia: { content: [{ content: { socialNetwork: "LinkedIn" } }] } },
					}),
				),
			).toEqual([
				{
					path: "datas.socialMedia.content.0.content.username",
					message: "Le nom d'utilisateur est requis",
				},
			]);
		});

		it("stat : libellé et valeur requis", () => {
			expect(
				issues(
					cv({
						modules: active("stat"),
						datas: { stat: { content: [{ content: { label: "Clients" } }] } },
					}),
				),
			).toEqual([{ path: "datas.stat.content.0.content.value", message: "La valeur est requise" }]);
			expect(
				issues(
					cv({
						modules: active("stat"),
						datas: { stat: { content: [{ content: { value: "12" } }] } },
					}),
				),
			).toEqual([{ path: "datas.stat.content.0.content.label", message: "Le libellé est requis" }]);
		});

		it("volunteering : titre et organisation requis", () => {
			const res = issues(
				cv({
					modules: active("volunteering"),
					datas: { volunteering: { content: [{ content: { description: "d" } }] } },
				}),
			);

			expect(res.map((r) => r.path)).toEqual([
				"datas.volunteering.content.0.content.title",
				"datas.volunteering.content.0.content.organisation",
			]);
		});

		it.each([
			["achievement", { description: "d" }],
			["certification", { organismeCertification: "Org" }],
			["formation", { organismeFormation: "Org" }],
			["project", { description: "d" }],
			["publication", { description: "d" }],
			["strength", { description: "d" }],
		])("%s : titre requis quand l'entrée n'est pas vide", (type, content) => {
			expect(
				issues(cv({ modules: active(type), datas: { [type]: { content: [{ content }] } } })),
			).toEqual([
				{ path: `datas.${type}.content.0.content.title`, message: "Le titre est requis" },
			]);
		});

		it.each([
			"achievement",
			"certification",
			"education",
			"expertise",
			"formation",
			"language",
			"passion",
			"prize",
			"project",
			"publication",
			"socialMedia",
			"strength",
			"stat",
			"volunteering",
			"experience",
		])("%s : une entrée vide est ignorée", (type) => {
			expect(
				issues(cv({ modules: active(type), datas: { [type]: { content: [{ content: {} }] } } })),
			).toEqual([]);
		});

		it("ne plante pas quand le contenu de la section n'est pas un tableau", () => {
			expect(
				issues(cv({ modules: active("experience"), datas: { experience: { content: null } } })),
			).toEqual([]);
			expect(
				issues(cv({ modules: active("experience"), datas: { experience: { content: "x" } } })),
			).toEqual([]);
		});
	});

	describe("sections uniques", () => {
		it("description : requise quand le module est actif", () => {
			const expected = [
				{
					path: "datas.description.content.description",
					message: "La description est requise",
				},
			];

			expect(issues(cv({ modules: active("description") }))).toEqual(expected);
			expect(
				issues(
					cv({
						modules: active("description"),
						datas: { description: { content: { description: "  " } } },
					}),
				),
			).toEqual(expected);
			expect(
				issues(
					cv({
						modules: active("description"),
						datas: { description: { content: { description: "Bonjour" } } },
					}),
				),
			).toEqual([]);
		});

		it("philosophy : citation requise quand le module est actif", () => {
			expect(issues(cv({ modules: active("philosophy") }))).toEqual([
				{ path: "datas.philosophy.content.citation", message: "La citation est requise" },
			]);
			expect(
				issues(
					cv({
						modules: active("philosophy"),
						datas: { philosophy: { content: { citation: "Carpe diem" } } },
					}),
				),
			).toEqual([]);
		});
	});

	describe("groupes", () => {
		it("skill : un groupe vide est ignoré, un groupe renseigné est accepté", () => {
			expect(
				issues(
					cv({
						modules: active("skill"),
						datas: {
							skillGroup: {
								content: [
									{ content: { skills: [] } },
									{ content: { title: "Langages", skills: [{ content: { name: "TS" } }] } },
								],
							},
						},
					}),
				),
			).toEqual([]);
		});

		it("tag et competence : acceptent des groupes renseignés", () => {
			expect(
				issues(
					cv({
						modules: active("tag", "competence"),
						datas: {
							tagGroup: {
								content: [{ content: { title: "T", tags: [{ content: { name: "a" } }] } }],
							},
							competenceGroup: {
								content: [{ content: { title: "C", competences: [{ content: { name: "b" } }] } }],
							},
						},
					}),
				),
			).toEqual([]);
		});
	});

	it("conserve settings et champs inconnus des sections (passthrough)", () => {
		const res = cvValidationSchema.safeParse(
			cv({
				datas: {
					header: { prenom: "Ada", nom: "L", style: { size: 12 } },
					experience: { settings: { show: true }, content: [] },
				},
			}),
		);

		expect(res.success).toBe(true);
		if (res.success) {
			const datas = res.data.datas as Datas;
			expect((datas.header as Datas).style).toEqual({ size: 12 });
			expect((datas.experience as Datas).settings).toEqual({ show: true });
		}
	});
});
