import type { Prisma } from "../../../generated/prisma/client";
import { slugifyTemplateName } from "../../../src/services/cv/templateSlug";
import { styleCategoryForTemplateName } from "./templateStyleCategories";

/** Ce que le seed sait écrire d'un template (le reste du catalogue appartient à l'admin). */
export type TemplateSeedSource = {
	name: string;
	structure: Prisma.InputJsonValue;
	defaultStyles: Prisma.InputJsonValue;
};

export type TemplateSeedWrite = {
	create: Prisma.CVTemplateCreateInput;
	update: Prisma.CVTemplateUpdateInput;
};

/**
 * Données d'upsert d'un template seed.
 *
 * - `create` : tout, y compris `isPremium` selon `premiumNames`.
 * - `update` : structure, styles, slug, catégorie de style, et `isPremium: true` pour les
 *   premium du seed (le seed ne dé-flague jamais). **Jamais** les champs commerciaux
 *   (prix, Price Stripe, capabilities, cadeaux, actif, mis en avant, ordre) : ils se posent en admin
 *   et doivent survivre à un re-seed.
 */
export function buildTemplateSeedWrite(
	source: TemplateSeedSource,
	premiumNames: ReadonlySet<string>,
): TemplateSeedWrite {
	const slug = slugifyTemplateName(source.name);
	const styleCategory = styleCategoryForTemplateName(source.name);
	const isPremium = premiumNames.has(source.name);

	return {
		create: {
			name: source.name,
			slug,
			structure: source.structure,
			defaultStyles: source.defaultStyles,
			styleCategory,
			isPremium,
		},
		update: {
			slug,
			structure: source.structure,
			defaultStyles: source.defaultStyles,
			styleCategory,
			...(isPremium ? { isPremium: true } : {}),
		},
	};
}

export type ExistingTemplateRef = {
	id: string;
	name: string;
	cvCount: number;
	unlockCount: number;
};

export type TemplateRemovalPlan = {
	removeIds: string[];
	kept: { name: string; reason: string }[];
};

/**
 * Templates en base qui ne sont plus dans le seed : supprimés seulement si aucun CV
 * ni déblocage ne les référence ; sinon conservés (et signalés dans le log du seed).
 */
export function planTemplateRemovals(
	existing: readonly ExistingTemplateRef[],
	seedNames: ReadonlySet<string>,
): TemplateRemovalPlan {
	const removeIds: string[] = [];
	const kept: TemplateRemovalPlan["kept"] = [];

	for (const template of existing) {
		if (seedNames.has(template.name)) continue;
		if (template.cvCount > 0 || template.unlockCount > 0) {
			kept.push({
				name: template.name,
				reason: `${template.cvCount} CV, ${template.unlockCount} déblocage(s)`,
			});
		} else {
			removeIds.push(template.id);
		}
	}

	return { removeIds, kept };
}
