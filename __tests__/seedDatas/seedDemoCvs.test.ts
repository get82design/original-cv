import { describe, expect, it } from "vitest";
import { DEMO_PROFILES } from "@/features/models-list/demoProfiles";
import { buildDemoCvInput } from "@/features/models-list/demoProfiles/buildDemoCvInput";
import { templateNamesForDemoProfile } from "@/features/models-list/demoProfiles/templateAssociation";
import { prismaTest } from "../../lib/prismaTest";
import { seedTemplates } from "../../prisma/seedDatas/cv-template";
import { demoCvTemplateName, seedDemoCvs } from "../../prisma/seedDatas/seed.demoCvs";
import { seedCvTemplates } from "../../prisma/seedDatas/seed.templates";

/** Une ligne `CVTemplate` simulée à partir de la définition de seed. */
function fakeTemplateRow(name: string) {
	const def = seedTemplates.find((t) => t.name === name);
	if (!def) throw new Error(`Template seed ${name} introuvable`);
	return { id: `tpl-${name}`, structure: def.structure, defaultStyles: def.defaultStyles };
}

describe("templateNamesForDemoProfile", () => {
	it("donne au moins un template à chaque profil, trié par nom", () => {
		for (const profile of DEMO_PROFILES) {
			const names = templateNamesForDemoProfile(profile.id);
			expect(names.length, profile.id).toBeGreaterThan(0);
			expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
		}
	});
});

describe("demoCvTemplateName", () => {
	it("choisit un template seedé associé au profil, gratuit en priorité", () => {
		for (const profile of DEMO_PROFILES) {
			const name = demoCvTemplateName(profile.id);
			expect(templateNamesForDemoProfile(profile.id)).toContain(name);
			expect(
				seedTemplates.some((t) => t.name === name),
				name,
			).toBe(true);
		}
	});

	it("lève une erreur pour un profil sans template", () => {
		expect(() => demoCvTemplateName("profil-inconnu")).toThrow(/Aucun template/);
	});
});

describe("buildDemoCvInput", () => {
	it.each(DEMO_PROFILES.map((p) => [p.id, p] as const))(
		"produit un CV enregistrable pour %s avec son template",
		(_id, profile) => {
			const name = demoCvTemplateName(profile.id);
			const input = buildDemoCvInput(profile, fakeTemplateRow(name));

			expect(input.templateId).toBe(`tpl-${name}`);
			expect(input.title).toBe(`CV - ${profile.header.prenom} ${profile.header.nom}`);
			expect(input.modules.length).toBeGreaterThan(0);
			expect(input.layoutGeneral).toBeDefined();
			expect(input.datas.experience?.content).toHaveLength(profile.experience.length);
			expect(input.datas.skillGroup?.content.length).toBeGreaterThan(0);
			expect(input.datas.header?.prenom).toBe(profile.header.prenom);
		},
	);

	it("garde le contenu du profil intact (le template n’écrase que les styles)", () => {
		const profile = DEMO_PROFILES[1]!;
		const a = buildDemoCvInput(profile, fakeTemplateRow(demoCvTemplateName(profile.id)));
		const otherName = seedTemplates.find((t) => t.name !== demoCvTemplateName(profile.id))!.name;
		const b = buildDemoCvInput(profile, fakeTemplateRow(otherName));
		expect(a.datas.experience?.content.map((e) => e.content.title)).toEqual(
			b.datas.experience?.content.map((e) => e.content.title),
		);
	});
});

describe("seedDemoCvs (base de test)", () => {
	it("crée un CV par profil, puis ne duplique rien au second passage", async () => {
		const user = await prismaTest.user.create({
			data: { name: "Démo", email: "demo-seed@test.com", password: "x" },
		});
		await seedCvTemplates(prismaTest);

		const first = await seedDemoCvs(prismaTest, user.id);
		expect(first).toHaveLength(DEMO_PROFILES.length);

		const cvs = await prismaTest.cV.findMany({ where: { userId: user.id } });
		expect(cvs.map((c) => c.title).sort()).toEqual(
			DEMO_PROFILES.map((p) => `CV - ${p.header.prenom} ${p.header.nom}`).sort(),
		);

		const second = await seedDemoCvs(prismaTest, user.id);
		expect(second).toEqual([]);
		expect(await prismaTest.cV.count({ where: { userId: user.id } })).toBe(DEMO_PROFILES.length);

		const profile = await prismaTest.profile.findUnique({ where: { userId: user.id } });
		expect(profile?.lastName).toBe(DEMO_PROFILES[0]!.header.nom);
	}, 120_000);
});
