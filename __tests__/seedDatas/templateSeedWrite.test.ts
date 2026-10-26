import { describe, expect, it } from "vitest";
import { PREMIUM_SEED_TEMPLATE_NAMES, seedTemplates } from "../../prisma/seedDatas/cv-template";
import {
	buildTemplateSeedWrite,
	planTemplateRemovals,
} from "../../prisma/seedDatas/cv-template/templateSeedWrite";

/** Champs posés en admin : le seed ne doit jamais les réécrire. */
const COMMERCIAL_FIELDS = [
	"priceCents",
	"priceCredits",
	"stripePriceId",
	"capabilities",
	"unlockGifts",
	"isActive",
	"isFeatured",
	"sortOrder",
] as const;

const seville = seedTemplates.find((t) => t.name === "Seville");
const stockholm = seedTemplates.find((t) => t.name === "Stockholm");

describe("buildTemplateSeedWrite", () => {
	it("update ne contient aucun champ commercial, pour tous les templates du seed", () => {
		for (const el of seedTemplates) {
			const { update, create } = buildTemplateSeedWrite(el, PREMIUM_SEED_TEMPLATE_NAMES);
			for (const field of COMMERCIAL_FIELDS) {
				expect(update, `${el.name} update.${field}`).not.toHaveProperty(field);
				expect(create, `${el.name} create.${field}`).not.toHaveProperty(field);
			}
		}
	});

	it("create pose isPremium selon PREMIUM_SEED_TEMPLATE_NAMES", () => {
		expect(buildTemplateSeedWrite(seville!, PREMIUM_SEED_TEMPLATE_NAMES).create.isPremium).toBe(
			true,
		);
		expect(buildTemplateSeedWrite(stockholm!, PREMIUM_SEED_TEMPLATE_NAMES).create.isPremium).toBe(
			false,
		);
	});

	it("update pose isPremium: true pour un premium, rien pour un gratuit (jamais de dé-flag)", () => {
		expect(buildTemplateSeedWrite(seville!, PREMIUM_SEED_TEMPLATE_NAMES).update.isPremium).toBe(
			true,
		);
		expect(
			buildTemplateSeedWrite(stockholm!, PREMIUM_SEED_TEMPLATE_NAMES).update,
		).not.toHaveProperty("isPremium");
	});

	it("update rafraîchit structure, styles, slug et catégorie", () => {
		const { create, update } = buildTemplateSeedWrite(stockholm!, PREMIUM_SEED_TEMPLATE_NAMES);
		expect(update.structure).toBe(stockholm!.structure);
		expect(update.defaultStyles).toBe(stockholm!.defaultStyles);
		expect(update.slug).toBe("stockholm");
		expect(update.slug).toBe(create.slug);
		expect(update.styleCategory).toBe(create.styleCategory);
	});
});

describe("planTemplateRemovals", () => {
	const seedNames = new Set(["Stockholm", "Seville"]);

	it("ne touche pas aux templates encore dans le seed", () => {
		const plan = planTemplateRemovals(
			[{ id: "a", name: "Stockholm", cvCount: 3, unlockCount: 1 }],
			seedNames,
		);
		expect(plan).toEqual({ removeIds: [], kept: [] });
	});

	it("supprime un template retiré du seed s'il n'est utilisé nulle part", () => {
		const plan = planTemplateRemovals(
			[{ id: "old", name: "Ancien", cvCount: 0, unlockCount: 0 }],
			seedNames,
		);
		expect(plan.removeIds).toEqual(["old"]);
		expect(plan.kept).toEqual([]);
	});

	it("conserve et signale un template retiré mais encore utilisé", () => {
		const plan = planTemplateRemovals(
			[
				{ id: "cv", name: "AvecCv", cvCount: 2, unlockCount: 0 },
				{ id: "unlock", name: "AvecUnlock", cvCount: 0, unlockCount: 1 },
			],
			seedNames,
		);
		expect(plan.removeIds).toEqual([]);
		expect(plan.kept).toEqual([
			{ name: "AvecCv", reason: "2 CV, 0 déblocage(s)" },
			{ name: "AvecUnlock", reason: "0 CV, 1 déblocage(s)" },
		]);
	});
});
