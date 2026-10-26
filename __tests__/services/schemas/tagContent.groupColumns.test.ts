import { describe, expect, it } from "vitest";
import { buildTagModule } from "../../../prisma/seedDatas/buildTemplateModules";
import { portlandTokens } from "../../../prisma/seedDatas/themeTokens";
import { tagContentSchema } from "../../../src/services/schemas/cvTemplate.schema";

const base = buildTagModule(portlandTokens, { order: 1, title: "Skills" }).settings.content;

describe("tagContentSchema — groupColumns", () => {
	it("un CV déjà enregistré (sans groupColumns) reste valide, groupColumns = 1", () => {
		const { groupColumns: _g, ...legacy } = base;
		expect(tagContentSchema.parse(legacy).groupColumns).toBe(1);
	});

	it("accepte 1 ou 2, refuse 3", () => {
		expect(tagContentSchema.parse({ ...base, groupColumns: 2 }).groupColumns).toBe(2);
		expect(() => tagContentSchema.parse({ ...base, groupColumns: 3 })).toThrow();
	});

	it("le builder de seed expose groupColumns (défaut 1, surchargeable)", () => {
		expect(base.groupColumns).toBe(1);
		expect(
			buildTagModule(portlandTokens, { order: 1, title: "Skills", groupColumns: 2 }).settings
				.content.groupColumns,
		).toBe(2);
	});
});
