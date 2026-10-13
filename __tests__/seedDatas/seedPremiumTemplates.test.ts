import { describe, expect, it } from "vitest";
import { PREMIUM_SEED_TEMPLATE_NAMES, seedTemplates } from "../../prisma/seedDatas/cv-template";
import { createCvTemplateSchema } from "../../src/services/schemas/cvTemplate.schema";

describe("templates premium du seed", () => {
	it("Valencia et Seville sont premium et présents dans seedTemplates", () => {
		const names = seedTemplates.map((t) => t.name);
		expect([...PREMIUM_SEED_TEMPLATE_NAMES].sort()).toEqual(["Seville", "Valencia"]);
		for (const name of PREMIUM_SEED_TEMPLATE_NAMES) expect(names).toContain(name);
	});

	it("Valencia : split three, header split cohérent", () => {
		const t = seedTemplates.find((x) => x.name === "Valencia");
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSplitThree");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(t?.structure.layout.headerPlacement).toBe("split");
	});

	it("Seville : sidebar three, header sidebar cohérent", () => {
		const t = seedTemplates.find((x) => x.name === "Seville");
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSidebarThree");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(t?.structure.layout.headerPlacement).toBe("sidebar");
		expect(t?.structure.layout.sidebarFooter).toBe(true);
	});

	it("les slugs et noms restent uniques", () => {
		const slugs = seedTemplates.map((t) => t.defaultStyles.slugTemplate);
		expect(new Set(slugs).size).toBe(slugs.length);
	});

	it("les nouveaux templates passent le schéma de création", () => {
		for (const name of PREMIUM_SEED_TEMPLATE_NAMES) {
			const t = seedTemplates.find((x) => x.name === name);
			expect(createCvTemplateSchema.safeParse(t).success).toBe(true);
		}
	});
});
