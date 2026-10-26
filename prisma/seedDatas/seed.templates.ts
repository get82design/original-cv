import type { PrismaClient } from "../../generated/prisma/client";
import { PREMIUM_SEED_TEMPLATE_NAMES, seedTemplates } from "./cv-template";
import { buildTemplateSeedWrite, planTemplateRemovals } from "./cv-template/templateSeedWrite";

/**
 * Upsert des templates du seed — séquentiel (le Promise.all saturait le pool Postgres).
 * Les champs commerciaux posés en admin (prix, Price Stripe, capabilities…) ne sont jamais réécrits.
 */
export async function seedCvTemplates(prisma: PrismaClient) {
	const existingNames = new Set(
		(await prisma.cVTemplate.findMany({ select: { name: true } })).map((t) => t.name),
	);

	let created = 0;
	let updated = 0;
	for (const el of seedTemplates) {
		const { create, update } = buildTemplateSeedWrite(el, PREMIUM_SEED_TEMPLATE_NAMES);
		await prisma.cVTemplate.upsert({ where: { name: el.name }, create, update });
		if (existingNames.has(el.name)) updated++;
		else created++;
	}

	const inDb = await prisma.cVTemplate.findMany({
		select: { id: true, name: true, _count: { select: { cvs: true, unlockedTemplates: true } } },
	});
	const { removeIds, kept } = planTemplateRemovals(
		inDb.map((t) => ({
			id: t.id,
			name: t.name,
			cvCount: t._count.cvs,
			unlockCount: t._count.unlockedTemplates,
		})),
		new Set(seedTemplates.map((t) => t.name)),
	);
	if (removeIds.length > 0) {
		await prisma.cVTemplate.deleteMany({ where: { id: { in: removeIds } } });
	}

	return { created, updated, removed: removeIds.length, kept };
}
