import { describe, expect, it } from "vitest";
import {
	parseImportDate,
	mapImportDraftToCvDatas,
	applyImportDraftToForm,
} from "../../../src/features/cv-editor/component/form/mapImportDraftToCvDatas";
import type { CvImportDraft } from "../../../src/services/schemas/cvImportDraft.schema";
import type { CvFormValues } from "../../../src/services/schemas/cvSave.schema";
import type { TemplateCv } from "../../../utils/trpc.types";
import { seedTemplates } from "../../../prisma/seedDatas/cv-template";
import { templateStructureSchema } from "../../../src/services/schemas/cvTemplate.schema";
import { formCvDefaultValue } from "../../../src/features/cv-editor/component/form/defaultValue";

const baseSettings = {
	sizeModel: "14px",
	weightModel: 400,
	colorSelect: "black" as const,
	sizeSelect: "md" as const,
	weightSelect: "md" as const,
	withPrimaryColor: false,
	textAlign: "left" as const,
};

const experienceContent = {
	title: baseSettings,
	company: baseSettings,
	periode: baseSettings,
	location: baseSettings,
	description: baseSettings,
	missions: baseSettings,
	withDescription: true,
	withListMissions: true,
	withLocation: true,
	withPeriode: true,
	withTitle: true,
	withCompany: true,
};

const minimalModel = {
	id: "tpl-1",
	name: "Test",
	structure: {
		layout: {
			columns: 1,
			marge: "md",
			space: "md",
			withPhoto: false,
			stylePhoto: "flat",
			listStyle: "none",
			titleSection: {
				textTransform: "capitalize",
				withIcon: false,
				iconStyle: "flat",
				withLigneDessous: false,
				withLigneDessus: false,
				lineWeight: "md",
				bottomSpaceLine: "md",
				topSpaceLine: "md",
				iconColor: "black",
				textAlign: "left",
			},
			typography: {
				fontFamily: "inter",
				roles: {
					body: "inter",
					headerTitle: "inter",
					headerSubTitle: "inter",
					sectionTitle: "inter",
				},
			},
		},
		header: {
			settings: {
				title: baseSettings,
				subTitle: baseSettings,
				content: baseSettings,
				nom: baseSettings,
				prenom: baseSettings,
			},
		},
		modules: [
			{
				type: "experience" as const,
				column: 0,
				order: 1,
				isActive: true,
				title: "Expériences",
				settings: {
					title: baseSettings,
					content: experienceContent,
				},
			},
			{
				type: "skill" as const,
				column: 0,
				order: 2,
				isActive: true,
				title: "Skills",
				settings: {
					title: baseSettings,
					content: {
						groupTitle: baseSettings,
						skills: baseSettings,
						design: "stars" as const,
						withGroupTitle: true,
					},
				},
			},
			{
				type: "description" as const,
				column: 0,
				order: 3,
				isActive: true,
				title: "Profil",
				settings: {
					title: baseSettings,
					content: { description: baseSettings },
				},
			},
		],
	},
	defaultStyles: {},
} as unknown as TemplateCv;

const sampleDraft: CvImportDraft = {
	identity: {
		firstName: "Ada",
		lastName: "Lovelace",
		email: "ada@example.com",
		title: "Mathématicienne",
	},
	description: "Pionnière du calcul.",
	experiences: [
		{
			title: "Analyste",
			company: "Analytical Engine",
			start: "1842-01",
			end: null,
			missions: [{ content: "Algorithmes" }],
		},
	],
	educations: [],
	formations: [],
	languages: [],
	skills: ["Math", "Logique"],
	certifications: [],
	socialMedias: [],
	warnings: [],
};

describe("parseImportDate", () => {
	it("parses YYYY, YYYY-MM and YYYY-MM-DD", () => {
		expect(parseImportDate("2020")?.getFullYear()).toBe(2020);
		expect(parseImportDate("2020-06")?.getMonth()).toBe(5);
		expect(parseImportDate("2020-06-15")?.getDate()).toBe(15);
	});

	it("returns undefined for empty / invalid", () => {
		expect(parseImportDate(null)).toBeUndefined();
		expect(parseImportDate("01/2020")).toBeUndefined();
	});
});

describe("mapImportDraftToCvDatas", () => {
	it("maps identity, experiences and flat skills into template modules", () => {
		const datas = mapImportDraftToCvDatas(sampleDraft, minimalModel);

		expect(datas?.header?.prenom).toBe("Ada");
		expect(datas?.header?.email).toBe("ada@example.com");
		// RGPD : jamais de date de naissance importée, masquée par défaut
		expect(datas?.header?.birthDate).toBeNull();
		expect(datas?.header?.birthDateDisplay).toBe("none");
		expect(datas?.experience?.content).toHaveLength(1);
		expect(datas?.experience?.content?.[0]?.content.title).toBe("Analyste");
		expect(datas?.experience?.content?.[0]?.content.missions).toHaveLength(1);
		expect(datas?.skillGroup?.content?.[0]?.content.skills).toHaveLength(2);
		expect(datas?.description?.content.description).toBe("Pionnière du calcul.");
	});
});

describe("applyImportDraftToForm", () => {
	it("merges draft into current form and sets title", () => {
		const current = {
			...formCvDefaultValue,
			templateId: "tpl-1",
		} as CvFormValues;

		const next = applyImportDraftToForm(current, sampleDraft, minimalModel);
		expect(next.title).toBe("CV - Ada Lovelace");
		expect(next.datas?.header?.prenom).toBe("Ada");
		expect(next.datas?.experience?.content).toHaveLength(1);
	});
});

/** Modèles réels du catalogue. */
const catalogue = seedTemplates.map((t) => {
	const structure = templateStructureSchema.parse(t.structure);
	return {
		name: t.name,
		structure,
		model: { ...t, id: t.name, structure } as unknown as TemplateCv,
	};
});

function importInto({ structure, model }: (typeof catalogue)[number], draft: CvImportDraft) {
	const current = { ...formCvDefaultValue, modules: structure.modules } as unknown as CvFormValues;
	return applyImportDraftToForm(current, draft, model);
}

describe("compétences importées", () => {
	it.each(catalogue.map((t) => [t.name, t] as const))("visibles sur %s", (_name, template) => {
		const next = importInto(template, sampleDraft);
		const active = (next.modules ?? []).filter((m) => m.isActive).map((m) => m.type as string);
		const names = [
			...(active.includes("skill") ? (next.datas?.skillGroup?.content ?? []) : []).flatMap((g) =>
				(g.content.skills ?? []).map((s) => s.content.name),
			),
			...(active.includes("tag") ? (next.datas?.tagGroup?.content ?? []) : []).flatMap((g) =>
				(g.content.tags ?? []).map((t) => t.content.name),
			),
			...(active.includes("competence")
				? (next.datas?.competenceGroup?.content ?? [])
				: []
			).flatMap((g) => (g.content.competences ?? []).map((c) => c.content.name)),
		];
		expect(names).toEqual(expect.arrayContaining(["Math", "Logique"]));
	});

	it("sans compétence lue : les sections du modèle ne changent pas", () => {
		const template = catalogue.find((t) => t.name === "Stockholm");
		if (!template) throw new Error("modèle absent");
		const next = importInto(template, { ...sampleDraft, skills: [] });
		expect(next.modules).toEqual(template.structure.modules);
	});
});

describe("dates importées", () => {
	const oslo = catalogue.find((t) => t.name === "Oslo");
	if (!oslo) throw new Error("modèle absent");
	const formationModel = catalogue.find((t) =>
		t.structure.modules.some((m) => m.type === "formation"),
	);
	if (!formationModel) throw new Error("modèle absent");
	const datas = (over: Partial<CvImportDraft>, template = oslo) =>
		importInto(template, { ...sampleDraft, ...over }).datas;

	it("affiche la période d'une expérience", () => {
		const content = datas({
			experiences: [
				{ title: "A", start: "2020-01", end: "2022-06", missions: [] },
				{ title: "B", start: "2023-03", end: null, missions: [] },
			],
		})?.experience?.content;
		expect(content?.[0]?.content).toMatchObject({ periode: "De janv 2020 à juin 2022" });
		expect(content?.[1]?.content).toMatchObject({
			periode: "De mars 2023 à aujourd'hui",
		});
	});

	it("affiche l'année d'une étude", () => {
		const content = datas({
			educations: [
				{ title: "Master", start: "2015", end: "2017" },
				{ title: "Licence", start: "2012" },
			],
		})?.education?.content;
		expect(content?.[0]?.content).toMatchObject({ year: "2017" });
		expect(content?.[1]?.content).toMatchObject({ year: "2012" });
	});

	it("affiche la période d'une formation", () => {
		const content = datas(
			{ formations: [{ title: "SEO", start: "2019-02", end: "2019-03" }] },
			formationModel,
		)?.formation?.content;
		expect(content?.[0]?.content).toMatchObject({ periode: "De févr 2019 à mars 2019" });

		const single = datas({ formations: [{ title: "SEO", start: "2019-02" }] }, formationModel);
		expect(single?.formation?.content?.[0]?.content).toMatchObject({ periode: "févr 2019" });
	});

	it("début inconnu : rien d'inventé à l'écran, et jamais de début après la fin", () => {
		const content = datas({
			experiences: [
				{ title: "A", start: null, end: null, missions: [] },
				{ title: "B", start: "", end: "2010", missions: [] },
			],
		})?.experience?.content;
		expect(content?.[0]?.content).toMatchObject({ periode: "", end: null });
		expect(content?.[1]?.content.start).toEqual(content?.[1]?.content.end);
	});
});
