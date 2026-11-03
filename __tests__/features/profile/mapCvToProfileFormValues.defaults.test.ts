import { describe, expect, it } from "vitest";

import { mapCvToProfileFormValues } from "../../../src/features/profile/mapCvToProfileFormValues";

type Cv = Parameters<typeof mapCvToProfileFormValues>[0];

const start = new Date("2020-01-01T00:00:00.000Z");
const end = new Date("2022-01-01T00:00:00.000Z");

function cv(over: Record<string, unknown> = {}): Cv {
	return {
		photo: null,
		headerCv: null,
		description: null,
		philosophy: null,
		...over,
	} as unknown as Cv;
}

describe("mapCvToProfileFormValues (valeurs par défaut et listes)", () => {
	describe("identité", () => {
		it("sans header : valeurs par défaut", () => {
			const out = mapCvToProfileFormValues(cv());

			expect(out).toMatchObject({
				firstName: "",
				lastName: "",
				email: null,
				phone: null,
				location: null,
				photo: null,
				drivingLicenses: [],
				hasVehicle: false,
				birthDate: null,
			});
		});

		it("reprend le header et la photo du CV", () => {
			const birthDate = new Date("1990-05-05T00:00:00.000Z");
			const out = mapCvToProfileFormValues(
				cv({
					photo: "/p.png",
					headerCv: {
						prenom: "Ada",
						nom: "Lovelace",
						email: "ada@test.local",
						phone: "0102030405",
						location: "Paris",
						drivingLicenses: ["B"],
						hasVehicle: true,
						birthDate,
					},
				}),
			);

			expect(out).toMatchObject({
				firstName: "Ada",
				lastName: "Lovelace",
				email: "ada@test.local",
				phone: "0102030405",
				location: "Paris",
				photo: "/p.png",
				drivingLicenses: ["B"],
				hasVehicle: true,
				birthDate,
			});
		});
	});

	describe("description et philosophie", () => {
		it("description : null si vide ou blanche, sinon reprise", () => {
			expect(mapCvToProfileFormValues(cv()).description).toBeNull();
			expect(
				mapCvToProfileFormValues(cv({ description: { description: "   " } })).description,
			).toBeNull();
			expect(
				mapCvToProfileFormValues(cv({ description: { description: "Bonjour" } })).description,
			).toEqual({ description: "Bonjour" });
		});

		it("philosophie : null sans citation, auteur null par défaut", () => {
			expect(mapCvToProfileFormValues(cv()).philosophy).toBeNull();
			expect(
				mapCvToProfileFormValues(cv({ philosophy: { citation: " ", author: "X" } })).philosophy,
			).toBeNull();
			expect(
				mapCvToProfileFormValues(cv({ philosophy: { citation: "Carpe diem", author: null } }))
					.philosophy,
			).toEqual({ citation: "Carpe diem", author: null });
		});
	});

	it("CV sans aucune liste : toutes les listes sont vides", () => {
		const out = mapCvToProfileFormValues(cv());

		for (const key of [
			"experiences",
			"strengths",
			"stats",
			"projects",
			"publications",
			"achievements",
			"volunteerings",
			"educations",
			"skillGroups",
			"languages",
			"tagGroups",
			"competenceGroups",
			"socialMedias",
			"expertises",
			"certifications",
			"formations",
			"passions",
			"prizes",
		] as const) {
			expect(out[key], key).toEqual([]);
		}
	});

	describe("listes", () => {
		it("experiences : conserve order et contenu, missions renumérotées avec nouveaux clientKey", () => {
			const out = mapCvToProfileFormValues(
				cv({
					experiences: [
						{
							id: "db-id",
							order: 3,
							title: "Dev",
							company: "ACME",
							start,
							end,
							location: "Lyon",
							description: "d",
							cvMissions: [{ id: "m-db", order: 1, content: "Mission" }],
						},
					],
				}),
			);

			const exp = out.experiences?.[0];
			expect(exp?.order).toBe(3);
			expect(exp?.content).toMatchObject({
				title: "Dev",
				company: "ACME",
				start,
				end,
				location: "Lyon",
				description: "d",
			});
			expect(exp?.content.missions).toEqual([
				{
					clientKey: expect.stringMatching(/^mission-/),
					order: 1,
					content: { content: "Mission" },
				},
			]);
		});

		it("n'expose jamais l'id base de données : clientKey neufs et préfixés", () => {
			const out = mapCvToProfileFormValues(
				cv({
					experiences: [{ id: "db-id", order: 0, title: "t", company: "c", start, end: null }],
					strengths: [{ id: "db-id", order: 0, title: "t" }],
				}),
			);

			expect(out.experiences?.[0]?.clientKey).toMatch(/^experience-/);
			expect(out.strengths?.[0]?.clientKey).toMatch(/^strength-/);
			expect(JSON.stringify(out)).not.toContain("db-id");
		});

		it("génère des clientKey distincts à chaque appel", () => {
			const input = cv({
				strengths: [
					{ order: 0, title: "a" },
					{ order: 1, title: "b" },
				],
			});

			const a = mapCvToProfileFormValues(input).strengths ?? [];
			const b = mapCvToProfileFormValues(input).strengths ?? [];

			const keys = [...a, ...b].map((s) => s.clientKey);
			expect(new Set(keys).size).toBe(4);
		});

		it("missions absentes : tableau vide (experiences, projects, volunteerings)", () => {
			const out = mapCvToProfileFormValues(
				cv({
					experiences: [{ order: 0, title: "t", company: "c", start }],
					projects: [{ order: 0, title: "p" }],
					volunteerings: [{ order: 0, title: "v", organisation: "o" }],
				}),
			);

			expect(out.experiences?.[0]?.content.missions).toEqual([]);
			expect(out.projects?.[0]?.content.missions).toEqual([]);
			expect(out.volunteerings?.[0]?.content.missions).toEqual([]);
		});

		it("projects : mappe les missions de cvMissions", () => {
			const out = mapCvToProfileFormValues(
				cv({
					projects: [
						{
							order: 0,
							title: "p",
							technology: "TS",
							result: "ok",
							cvMissions: [{ order: 0, content: "M" }],
						},
					],
				}),
			);

			expect(out.projects?.[0]?.content).toMatchObject({ technology: "TS", result: "ok" });
			expect(out.projects?.[0]?.content.missions).toHaveLength(1);
		});

		it("educations : obtained vaut COMPLETED par défaut", () => {
			const out = mapCvToProfileFormValues(
				cv({
					educations: [
						{ order: 0, school: "MIT", obtained: null },
						{ order: 1, school: "ENS", obtained: "IN_PROGRESS" },
					],
				}),
			);

			expect(out.educations?.[0]?.content.obtained).toBe("COMPLETED");
			expect(out.educations?.[1]?.content.obtained).toBe("IN_PROGRESS");
		});

		it("formations : organisme vide et status COMPLETED par défaut", () => {
			const out = mapCvToProfileFormValues(
				cv({ formations: [{ order: 0, title: "f", organismeFormation: null, status: null }] }),
			);

			expect(out.formations?.[0]?.content).toMatchObject({
				organismeFormation: "",
				status: "COMPLETED",
			});
		});

		it("certifications : organisme vide par défaut", () => {
			const out = mapCvToProfileFormValues(
				cv({ certifications: [{ order: 0, title: "AWS", organismeCertification: null }] }),
			);

			expect(out.certifications?.[0]?.content.organismeCertification).toBe("");
		});

		it("socialMedias : réseau et identifiant vides par défaut", () => {
			const out = mapCvToProfileFormValues(
				cv({ socialMedias: [{ order: 0, icon: "x", socialNetwork: null, username: null }] }),
			);

			expect(out.socialMedias?.[0]?.content).toEqual({
				icon: "x",
				socialNetwork: "",
				username: "",
			});
		});

		it("prizes : icône faTrophy par défaut", () => {
			const out = mapCvToProfileFormValues(
				cv({
					prizes: [
						{ order: 0, title: "a", icon: null, domaine: "d" },
						{ order: 1, title: "b", icon: "faStar", domaine: "d" },
					],
				}),
			);

			expect(out.prizes?.[0]?.content.icon).toBe("faTrophy");
			expect(out.prizes?.[1]?.content.icon).toBe("faStar");
		});

		it("stats, achievements, publications, languages, passions, expertises", () => {
			const out = mapCvToProfileFormValues(
				cv({
					stats: [{ order: 0, label: "Clients", value: "120" }],
					achievements: [{ order: 0, title: "a", description: "d", technology: "t", year: 2020 }],
					publications: [
						{ order: 0, title: "p", start, end, journalName: "J", description: "d", url: "u" },
					],
					languages: [{ order: 0, name: "Français", level: "NATIVE" }],
					passions: [{ order: 0, title: "Chess", icon: "faChess" }],
					expertises: [{ order: 0, title: "Cloud", level: "EXPERT" }],
				}),
			);

			expect(out.stats?.[0]?.content).toEqual({ label: "Clients", value: "120" });
			expect(out.achievements?.[0]?.content).toEqual({
				title: "a",
				description: "d",
				technology: "t",
				year: 2020,
			});
			expect(out.publications?.[0]?.content).toMatchObject({ journalName: "J", url: "u" });
			expect(out.languages?.[0]?.content).toEqual({ name: "Français", level: "NATIVE" });
			expect(out.passions?.[0]?.content).toEqual({ title: "Chess", icon: "faChess" });
			expect(out.expertises?.[0]?.content).toEqual({ title: "Cloud", level: "EXPERT" });
		});
	});

	describe("groupes", () => {
		it("skillGroups : skills avec nom, skillId et niveau", () => {
			const out = mapCvToProfileFormValues(
				cv({
					skillGroups: [
						{
							order: 0,
							title: "Langages",
							skills: [{ order: 0, skillId: "s1", level: "EXPERT", skill: { name: "TS" } }],
						},
						{ order: 1, title: "Vide", skills: undefined },
					],
				}),
			);

			expect(out.skillGroups?.[0]?.content.skills).toEqual([
				{
					clientKey: expect.stringMatching(/^skill-/),
					order: 0,
					content: { name: "TS", skillId: "s1", level: "EXPERT" },
				},
			]);
			expect(out.skillGroups?.[1]?.content.skills).toEqual([]);
		});

		it("tagGroups : tags avec nom et tagId", () => {
			const out = mapCvToProfileFormValues(
				cv({
					tagGroups: [
						{ order: 0, title: "T", tags: [{ order: 0, tagId: "t1", tag: { name: "Remote" } }] },
						{ order: 1, title: "Vide", tags: null },
					],
				}),
			);

			expect(out.tagGroups?.[0]?.content.tags?.[0]?.content).toEqual({
				name: "Remote",
				tagId: "t1",
			});
			expect(out.tagGroups?.[1]?.content.tags).toEqual([]);
		});

		it("competenceGroups : lit cv.competences / cvCompetences", () => {
			const out = mapCvToProfileFormValues(
				cv({
					competences: [
						{
							order: 0,
							title: "Gestion",
							cvCompetences: [{ order: 0, competenceId: "c1", competence: { name: "Lead" } }],
						},
						{ order: 1, title: "Vide" },
					],
				}),
			);

			expect(out.competenceGroups?.[0]?.content.competences?.[0]?.content).toEqual({
				name: "Lead",
				competenceId: "c1",
			});
			expect(out.competenceGroups?.[1]?.content.competences).toEqual([]);
		});
	});
});
