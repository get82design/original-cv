import { describe, expect, it } from "vitest";
import { buildDemoFormValues, getDemoProfile } from "@/features/models-list/demoProfiles";
import { applyTemplateItemSettings } from "@/features/models-list/demoProfiles/applyTemplateItemSettings";
import { buildDemoCvInput } from "@/features/models-list/demoProfiles/buildDemoCvInput";
import { templateStructureSchema } from "@/services/schemas/cvTemplate.schema";
import { seedTemplates } from "../../../prisma/seedDatas/cv-template";

const clara = getDemoProfile("clara-delorme");

function moduleContent(
	template: (typeof seedTemplates)[number],
	type: string,
): Record<string, unknown> {
	const mod = templateStructureSchema
		.parse(template.structure)
		.modules.find((m) => m.type === type);
	return ((mod?.settings as { content?: Record<string, unknown> } | undefined)?.content ??
		{}) as Record<string, unknown>;
}

describe("applyTemplateItemSettings", () => {
	it("reprend les réglages du module du template pour chaque item", () => {
		const template = seedTemplates[0]!;
		const form = applyTemplateItemSettings(buildDemoFormValues(clara), template);

		const expStyle = form.datas?.experience?.content[0]?.content.settings;
		expect(expStyle?.title).toEqual(moduleContent(template, "experience").title);
		expect(expStyle?.company).toEqual(moduleContent(template, "experience").company);

		const eduStyle = form.datas?.education?.content[0]?.content.settings;
		expect(eduStyle?.diplome).toEqual(moduleContent(template, "education").diplome);

		const statStyle = form.datas?.stat?.content[0]?.content.settings;
		expect(statStyle).toEqual(moduleContent(template, "stat"));
	});

	it("ne met pas tout en couleur principale ni à la même taille (titre ≠ méta ≠ corps)", () => {
		const form = applyTemplateItemSettings(buildDemoFormValues(clara), seedTemplates[0]!);
		const s = form.datas?.experience?.content[0]?.content.settings;
		expect(s?.title).not.toEqual(s?.company);
		expect(s?.title?.sizeModel).not.toBe(s?.missions?.sizeModel);
	});

	it("laisse les expériences sans description ne pas en afficher", () => {
		const form = applyTemplateItemSettings(buildDemoFormValues(clara), seedTemplates[0]!);
		expect(form.datas?.experience?.content[0]?.content.settings?.withDescription).toBe(false);
	});

	it("garde le contenu et ne touche pas les sections sans module", () => {
		const base = buildDemoFormValues(clara);
		const form = applyTemplateItemSettings(base, seedTemplates[0]!);
		expect(form.datas?.experience?.content[0]?.content.title).toBe(
			base.datas?.experience?.content[0]?.content.title,
		);
		expect(form.datas?.description).toEqual(base.datas?.description);
	});

	it("produit des réglages qui passent le schéma de sauvegarde, pour tous les templates", () => {
		for (const template of seedTemplates) {
			const input = buildDemoCvInput(clara, { id: "tpl", ...template });
			expect(input.datas.experience?.content.length, template.name).toBeGreaterThan(0);
		}
	});
});
