import { describe, expect, it } from "vitest";
import { seedTemplates } from "../../../prisma/seedDatas/cv-template";
import type { ProfileComplete } from "../../../src/features/cv-editor/component/form/FormCv";
import { mapProfileToCvDatas } from "../../../src/features/cv-editor/component/form/mapProfileToCvDatas";
import { templateStructureSchema } from "../../../src/services/schemas/cvTemplate.schema";

type Structure = ReturnType<typeof templateStructureSchema.parse>;

const baseStructure = templateStructureSchema.parse(seedTemplates[0]!.structure);

/** Ne garde que les modules demandés : le reste du template (layout, header) est réel. */
function modelWith(...types: string[]) {
	const modules = baseStructure.modules.filter((m) => types.includes(m.type));
	return { structure: { ...baseStructure, modules } as Structure } as never;
}

/** `mapProfileToCvDatas` est typé Partial<…> possiblement undefined : on le rend non nul. */
function map(p: ProfileComplete, model: never) {
	return mapProfileToCvDatas(p, model) as NonNullable<ReturnType<typeof mapProfileToCvDatas>>;
}

const mission = { id: "m1", order: 0, content: "Mission A" };

function profile(over: Record<string, unknown> = {}): ProfileComplete {
	return {
		firstName: "Ada",
		lastName: "Lovelace",
		phone: "0102030405",
		email: "ada@test.local",
		location: "Paris",
		drivingLicenses: ["B"],
		hasVehicle: true,
		birthDate: null,
		experiences: [
			{
				id: "e1",
				order: 0,
				title: "Dev",
				company: "ACME",
				start: new Date("2020-01-01"),
				end: null,
				description: null,
				location: null,
				missions: [mission],
			},
		],
		educations: [
			{
				id: "ed1",
				order: 1,
				title: null,
				school: "MIT",
				degree: null,
				start: new Date("2015-01-01"),
				end: null,
				obtained: true,
				city: null,
			},
		],
		strengths: [{ id: "s1", order: 0, title: "Rigueur", description: null, icon: null }],
		stats: [{ id: "st1", order: 0, label: "Clients", value: "120" }],
		languages: [{ id: "l1", order: 0, name: "Français", level: "NATIVE" }],
		achievements: [],
		projects: [],
		passions: [],
		expertises: [],
		certifications: [{ id: "c1", order: 0, title: "AWS", organismeCertification: null }],
		prizes: [],
		publications: [],
		volunteerings: [],
		socialMedias: [{ id: "sm1", order: 0, socialNetwork: null, username: "ada", icon: null }],
		formations: [],
		skills: [
			{
				id: "sg1",
				order: 0,
				title: null,
				skills: [
					{ id: "sk1", order: 0, skillId: "skill-1", level: "EXPERT", skill: { name: "TS" } },
				],
			},
		],
		competences: [
			{
				id: "cg1",
				order: 0,
				title: "Gestion",
				competences: [
					{ id: "cp1", order: 0, competenceId: "comp-1", competence: { name: "Lead" } },
				],
			},
		],
		tags: [
			{
				id: "tg1",
				order: 0,
				title: null,
				tags: [{ id: "t1", order: 0, tagId: "tag-1", tag: { name: "Remote" } }],
			},
		],
		description: { description: "Bonjour" },
		philosophy: { citation: "Carpe diem", author: "Horace" },
		...over,
	} as unknown as ProfileComplete;
}

describe("mapProfileToCvDatas", () => {
	describe("header", () => {
		it("reprend l'identité et les contacts du profil et les réglages du template", () => {
			const out = map(profile(), modelWith());

			expect(out.header).toMatchObject({
				prenom: "Ada",
				nom: "Lovelace",
				title: "Ada Lovelace",
				subtitle: "",
				phone: "0102030405",
				email: "ada@test.local",
				location: "Paris",
				drivingLicenses: ["B"],
				hasVehicle: true,
				birthDate: null,
				birthDateDisplay: "none",
			});
			expect(out.header?.settings).toEqual(baseStructure.header.settings);
		});

		it("remplace les champs de contact absents par des valeurs par défaut", () => {
			const out = map(
				profile({
					phone: null,
					email: null,
					location: null,
					drivingLicenses: null,
					hasVehicle: null,
				}),
				modelWith(),
			);

			expect(out.header).toMatchObject({
				phone: "",
				email: "",
				location: "",
				drivingLicenses: [],
				hasVehicle: false,
			});
		});
	});

	describe("sections selon les modules du template", () => {
		it("sans module : seul le header est produit", () => {
			expect(Object.keys(map(profile(), modelWith()))).toEqual(["header"]);
		});

		it("ne produit que les sections dont le module existe", () => {
			const out = map(profile(), modelWith("experience", "stat"));

			expect(Object.keys(out).sort()).toEqual(["experience", "header", "stat"]);
		});

		it("rejette une structure de template invalide", () => {
			expect(() => map(profile(), { structure: { modules: [] } } as never)).toThrow();
		});
	});

	describe("dates affichées", () => {
		it("remplit la période des expériences et l'année des études", () => {
			const p = profile();
			Object.assign(p.experiences[0] as object, { end: new Date("2022-06-15") });
			const out = map(p, modelWith("experience", "education"));

			expect(out.experience?.content[0]?.content).toMatchObject({
				periode: "De janv 2020 à juin 2022",
			});
			expect(out.education?.content[0]?.content).toMatchObject({ year: "2015" });
		});
	});

	describe("experience", () => {
		it("mappe clientKey, order, champs et missions", () => {
			const out = map(profile(), modelWith("experience"));

			const section = out.experience;
			expect(section?.content).toHaveLength(1);
			expect(section?.content[0]).toMatchObject({
				clientKey: "e1",
				order: 0,
				content: {
					title: "Dev",
					company: "ACME",
					description: undefined,
					location: undefined,
					missions: [{ clientKey: "m1", order: 0, content: { content: "Mission A" } }],
				},
			});
		});

		it("reprend le titre et les réglages du module", () => {
			const mod = baseStructure.modules.find((m) => m.type === "experience");
			if (!mod) throw new Error("le template de seed doit contenir un module experience");
			const out = map(profile(), modelWith("experience"));

			expect(out.experience?.title).toBe(mod.title);
			expect(out.experience?.settings).toEqual({
				title: (mod.settings as { title: unknown }).title,
			});
		});

		it("tolère des missions absentes", () => {
			const p = profile();
			(p.experiences[0] as unknown as { missions: unknown }).missions = undefined;

			const out = map(p, modelWith("experience"));

			expect(out.experience?.content[0]?.content).toMatchObject({ missions: [] });
		});

		it("section vide quand le profil n'a aucune expérience", () => {
			const out = map(profile({ experiences: [] }), modelWith("experience"));

			expect(out.experience?.content).toEqual([]);
		});
	});

	describe("valeurs nulles → défauts", () => {
		it("education : title/degree vides, end/city undefined", () => {
			const out = map(profile(), modelWith("education"));

			expect(out.education?.content[0]?.content).toMatchObject({
				title: "",
				school: "MIT",
				degree: "",
				end: undefined,
				city: undefined,
				obtained: true,
			});
		});

		it("certification : organisme vide", () => {
			const out = map(profile(), modelWith("certification"));

			expect(out.certification?.content[0]?.content).toMatchObject({
				title: "AWS",
				organismeCertification: "",
			});
		});

		it("socialMedia : réseau undefined et icône vide", () => {
			const out = map(profile(), modelWith("socialMedia"));

			expect(out.socialMedia?.content[0]?.content).toMatchObject({
				socialNetwork: undefined,
				username: "ada",
				icon: "",
			});
		});

		it("strength : description/icône undefined", () => {
			const out = map(profile(), modelWith("strength"));

			expect(out.strength?.content[0]?.content).toMatchObject({
				title: "Rigueur",
				description: undefined,
				icon: undefined,
			});
		});

		it("stat : tolère l'absence de liste", () => {
			const out = map(profile({ stats: undefined }), modelWith("stat"));

			expect(out.stat?.content).toEqual([]);
		});
	});

	describe("groupes", () => {
		it("skill → skillGroup avec titre vide par défaut et niveaux", () => {
			const out = map(profile(), modelWith("skill"));

			expect(out.skillGroup?.content[0]).toMatchObject({
				clientKey: "sg1",
				content: {
					title: "",
					skills: [
						{ clientKey: "sk1", content: { name: "TS", skillId: "skill-1", level: "EXPERT" } },
					],
				},
			});
		});

		it("competence → competenceGroup", () => {
			const out = map(profile(), modelWith("competence"));

			expect(out.competenceGroup?.content[0]).toMatchObject({
				content: {
					title: "Gestion",
					competences: [{ clientKey: "cp1", content: { name: "Lead", competenceId: "comp-1" } }],
				},
			});
		});

		it("tag → tagGroup, tolère l'absence de tags", () => {
			const out = map(profile(), modelWith("tag"));
			expect(out.tagGroup?.content[0]).toMatchObject({
				content: {
					title: "",
					tags: [{ clientKey: "t1", content: { name: "Remote", tagId: "tag-1" } }],
				},
			});

			const sans = map(
				profile({ tags: [{ id: "tg2", order: 0, title: "X", tags: undefined }] }),
				modelWith("tag"),
			);
			expect(sans.tagGroup?.content[0]?.content).toMatchObject({ title: "X", tags: [] });
		});
	});

	describe("sections uniques", () => {
		it("description : texte du profil ou chaîne vide", () => {
			expect(map(profile(), modelWith("description")).description?.content).toEqual({
				description: "Bonjour",
			});
			expect(
				map(profile({ description: null }), modelWith("description")).description?.content,
			).toEqual({ description: "" });
		});

		it("philosophy : citation et auteur ou chaînes vides", () => {
			expect(map(profile(), modelWith("philosophy")).philosophy?.content).toEqual({
				citation: "Carpe diem",
				author: "Horace",
			});
			expect(
				map(profile({ philosophy: null }), modelWith("philosophy")).philosophy?.content,
			).toEqual({ citation: "", author: "" });
		});
	});

	describe("sections à champs optionnels", () => {
		const d = new Date("2021-05-01");

		it("language : nom et niveau", () => {
			const out = map(profile(), modelWith("language"));

			expect(out.language?.content[0]).toMatchObject({
				clientKey: "l1",
				order: 0,
				content: { name: "Français", level: "NATIVE" },
			});
		});

		describe("achievement", () => {
			it("champs renseignés repris tels quels", () => {
				const out = map(
					profile({
						achievements: [
							{ id: "a1", order: 0, title: "Perf", description: "d", technology: "Go", year: 2020 },
						],
					}),
					modelWith("achievement"),
				);

				expect(out.achievement?.content[0]).toMatchObject({
					clientKey: "a1",
					content: { title: "Perf", description: "d", technology: "Go", year: 2020 },
				});
			});

			it("valeurs nulles → undefined", () => {
				const out = map(
					profile({
						achievements: [
							{
								id: "a1",
								order: 0,
								title: "Perf",
								description: null,
								technology: null,
								year: null,
							},
						],
					}),
					modelWith("achievement"),
				);

				expect(out.achievement?.content[0]?.content).toMatchObject({
					description: undefined,
					technology: undefined,
					year: undefined,
				});
			});
		});

		describe("project", () => {
			it("champs renseignés et missions", () => {
				const out = map(
					profile({
						projects: [
							{
								id: "p1",
								order: 0,
								title: "App",
								description: "d",
								result: "r",
								technology: "TS",
								start: d,
								end: d,
								location: "Lyon",
								missions: [mission],
							},
						],
					}),
					modelWith("project"),
				);

				expect(out.project?.content[0]).toMatchObject({
					clientKey: "p1",
					content: {
						title: "App",
						description: "d",
						result: "r",
						technology: "TS",
						start: d,
						end: d,
						location: "Lyon",
						missions: [{ clientKey: "m1", order: 0, content: { content: "Mission A" } }],
					},
				});
			});

			it("valeurs nulles et missions absentes → undefined / []", () => {
				const out = map(
					profile({
						projects: [
							{
								id: "p1",
								order: 0,
								title: "App",
								description: null,
								result: null,
								technology: null,
								start: null,
								end: null,
								location: null,
								missions: undefined,
							},
						],
					}),
					modelWith("project"),
				);

				expect(out.project?.content[0]?.content).toMatchObject({
					description: undefined,
					result: undefined,
					technology: undefined,
					start: undefined,
					end: undefined,
					location: undefined,
					missions: [],
				});
			});
		});

		it("passion : icône reprise ou undefined", () => {
			const out = map(
				profile({
					passions: [
						{ id: "pa1", order: 0, title: "Voile", icon: "pi-star" },
						{ id: "pa2", order: 1, title: "Chess", icon: null },
					],
				}),
				modelWith("passion"),
			);

			expect(out.passion?.content.map((c) => c.content.icon)).toEqual(["pi-star", undefined]);
		});

		it("expertise : titre et niveau", () => {
			const out = map(
				profile({ expertises: [{ id: "x1", order: 0, title: "SQL", level: 4 }] }),
				modelWith("expertise"),
			);

			expect(out.expertise?.content[0]).toMatchObject({
				clientKey: "x1",
				content: { title: "SQL", level: 4 },
			});
		});

		it("prize : domaine et icône reprise ou undefined", () => {
			const out = map(
				profile({
					prizes: [
						{ id: "z1", order: 0, title: "Or", domaine: "Sport", icon: "pi-trophy" },
						{ id: "z2", order: 1, title: "Argent", domaine: "Art", icon: null },
					],
				}),
				modelWith("prize"),
			);

			expect(out.prize?.content.map((c) => c.content)).toMatchObject([
				{ title: "Or", domaine: "Sport", icon: "pi-trophy" },
				{ title: "Argent", domaine: "Art", icon: undefined },
			]);
		});

		describe("publication", () => {
			it("champs renseignés", () => {
				const out = map(
					profile({
						publications: [
							{
								id: "pu1",
								order: 0,
								title: "Paper",
								description: "d",
								start: d,
								end: d,
								url: "https://x.test",
								journalName: "Nature",
							},
						],
					}),
					modelWith("publication"),
				);

				expect(out.publication?.content[0]?.content).toMatchObject({
					title: "Paper",
					description: "d",
					start: d,
					end: d,
					url: "https://x.test",
					journalName: "Nature",
				});
			});

			it("valeurs nulles → undefined", () => {
				const out = map(
					profile({
						publications: [
							{
								id: "pu1",
								order: 0,
								title: "Paper",
								description: null,
								start: null,
								end: null,
								url: null,
								journalName: null,
							},
						],
					}),
					modelWith("publication"),
				);

				expect(out.publication?.content[0]?.content).toMatchObject({
					description: undefined,
					start: undefined,
					end: undefined,
					url: undefined,
					journalName: undefined,
				});
			});
		});

		describe("volunteering", () => {
			it("champs renseignés et missions", () => {
				const out = map(
					profile({
						volunteerings: [
							{
								id: "v1",
								order: 0,
								title: "Bénévole",
								organisation: "ONG",
								start: d,
								end: d,
								location: "Nice",
								description: "d",
								missions: [mission],
							},
						],
					}),
					modelWith("volunteering"),
				);

				expect(out.volunteering?.content[0]).toMatchObject({
					clientKey: "v1",
					content: {
						title: "Bénévole",
						organisation: "ONG",
						start: d,
						end: d,
						location: "Nice",
						description: "d",
						missions: [{ clientKey: "m1", order: 0, content: { content: "Mission A" } }],
					},
				});
			});

			it("valeurs nulles et missions absentes → undefined / []", () => {
				const out = map(
					profile({
						volunteerings: [
							{
								id: "v1",
								order: 0,
								title: "Bénévole",
								organisation: "ONG",
								start: null,
								end: null,
								location: null,
								description: null,
								missions: undefined,
							},
						],
					}),
					modelWith("volunteering"),
				);

				expect(out.volunteering?.content[0]?.content).toMatchObject({
					start: undefined,
					end: undefined,
					location: undefined,
					description: undefined,
					missions: [],
				});
			});
		});

		describe("formation", () => {
			it("organisme et fin renseignés", () => {
				const out = map(
					profile({
						formations: [
							{
								id: "f1",
								order: 0,
								title: "Master",
								organismeFormation: "Univ",
								status: "DONE",
								start: d,
								end: d,
							},
						],
					}),
					modelWith("formation"),
				);

				expect(out.formation?.content[0]?.content).toMatchObject({
					title: "Master",
					organismeFormation: "Univ",
					status: "DONE",
					start: d,
					end: d,
				});
			});

			it("organisme et fin nuls → chaîne vide / undefined", () => {
				const out = map(
					profile({
						formations: [
							{
								id: "f1",
								order: 0,
								title: "Master",
								organismeFormation: null,
								status: "DONE",
								start: d,
								end: null,
							},
						],
					}),
					modelWith("formation"),
				);

				expect(out.formation?.content[0]?.content).toMatchObject({
					organismeFormation: "",
					end: undefined,
				});
			});
		});

		it("education : champs renseignés repris", () => {
			const out = map(
				profile({
					educations: [
						{
							id: "ed1",
							order: 0,
							title: "Licence",
							school: "MIT",
							degree: "BSc",
							start: d,
							end: d,
							obtained: false,
							city: "Boston",
						},
					],
				}),
				modelWith("education"),
			);

			expect(out.education?.content[0]?.content).toMatchObject({
				title: "Licence",
				degree: "BSc",
				end: d,
				city: "Boston",
				obtained: false,
			});
		});

		it("experience : champs optionnels renseignés repris", () => {
			const p = profile();
			Object.assign(p.experiences[0] as object, { description: "d", location: "Paris" });

			const out = map(p, modelWith("experience"));

			expect(out.experience?.content[0]?.content).toMatchObject({
				description: "d",
				location: "Paris",
			});
		});

		it("skill : titre renseigné repris", () => {
			const p = profile();
			Object.assign(p.skills[0] as object, { title: "Backend" });

			expect(map(p, modelWith("skill")).skillGroup?.content[0]?.content).toMatchObject({
				title: "Backend",
			});
		});
	});
});
