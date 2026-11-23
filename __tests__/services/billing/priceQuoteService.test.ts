import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { PriceQuoteService } from "../../../src/services/billing/priceQuoteService";
import { NotFoundError, ValidationError } from "../../../src/services/errors";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

const service = new PriceQuoteService();

function promo(data: Record<string, unknown> = {}) {
	return prismaTest.promotion.create({
		data: { name: "Soldes", scope: "SITE", discountType: "PERCENT", discountValue: 20, ...data },
	});
}

function pack(data: Record<string, unknown> = {}) {
	return prismaTest.creditPack.create({
		data: {
			name: "Pack 5",
			priceCents: 1000,
			downloadCredits: 5,
			stripePriceId: "price_p",
			...data,
		},
	});
}

describe("priceQuoteService.quoteItem", () => {
	it("pack : prix catalogue lu en base, promo site appliquée", async () => {
		const user = await createTestUser();
		const p = await pack();
		await promo();
		expect(await service.quoteItem(user.id, { kind: "CREDIT_PACK", itemId: p.id })).toEqual({
			listPriceCents: 1000,
			finalPriceCents: 800,
			discountCents: 200,
			promotionName: "Soldes",
			codeIgnored: false,
		});
	});

	it("pack inconnu ou inactif", async () => {
		const user = await createTestUser();
		const off = await pack({ isActive: false });
		await expect(
			service.quoteItem(user.id, { kind: "CREDIT_PACK", itemId: "nope" }),
		).rejects.toBeInstanceOf(NotFoundError);
		await expect(
			service.quoteItem(user.id, { kind: "CREDIT_PACK", itemId: off.id }),
		).rejects.toBeInstanceOf(ValidationError);
	});

	it("template : refuse un modèle non premium, applique une promo article sur un premium", async () => {
		const user = await createTestUser();
		const t = await createTestTemplate();
		await expect(
			service.quoteItem(user.id, { kind: "TEMPLATE_UNLOCK", itemId: t.id }),
		).rejects.toBeInstanceOf(ValidationError);

		await prismaTest.cVTemplate.update({
			where: { id: t.id },
			data: { isPremium: true, isActive: true, priceCents: 500, stripePriceId: "price_t" },
		});
		await promo({
			scope: "ITEM",
			targetKind: "TEMPLATE_UNLOCK",
			targetId: t.id,
			discountValue: 50,
		});
		const q = await service.quoteItem(user.id, { kind: "TEMPLATE_UNLOCK", itemId: t.id });
		expect(q).toMatchObject({ listPriceCents: 500, finalPriceCents: 250 });
	});

	it("emplacement CV : prix de l'offre", async () => {
		const user = await createTestUser();
		const q = await service.quoteItem(user.id, { kind: "CV_SLOT" });
		expect(q).toMatchObject({ listPriceCents: 300, finalPriceCents: 300, promotionName: null });
	});

	it("code valide appliqué, code invalide en erreur", async () => {
		const user = await createTestUser();
		const p = await pack();
		await promo({ scope: "CODE", code: "BIG", discountValue: 50 });
		const ok = await service.quoteItem(user.id, { kind: "CREDIT_PACK", itemId: p.id, code: "big" });
		expect(ok.finalPriceCents).toBe(500);
		await expect(
			service.quoteItem(user.id, { kind: "CREDIT_PACK", itemId: p.id, code: "NOPE" }),
		).rejects.toMatchObject({ message: "Code promo invalide ou expiré" });
	});
});

describe("priceQuoteService.quotePacks", () => {
	it("ne liste que les packs en vente", async () => {
		const user = await createTestUser();
		const a = await pack();
		await pack({ name: "Inactif", isActive: false });
		await pack({ name: "Sans Price", stripePriceId: null });
		const quotes = await service.quotePacks(user.id);
		expect(quotes.map((q) => q.packId)).toEqual([a.id]);
		expect(quotes[0]).toMatchObject({ finalPriceCents: 1000, codeError: null });
	});

	it("un code refusé pour un pack est signalé sur ce pack, sans bloquer les autres", async () => {
		const user = await createTestUser();
		const a = await pack({ name: "A" });
		const b = await pack({ name: "B", priceCents: 2000 });
		await promo({ scope: "CODE", code: "ONLYA", targetKind: "CREDIT_PACK", targetId: a.id });
		const quotes = await service.quotePacks(user.id, "ONLYA");
		const qa = quotes.find((q) => q.packId === a.id);
		const qb = quotes.find((q) => q.packId === b.id);
		expect(qa).toMatchObject({ finalPriceCents: 800, codeError: null });
		expect(qb).toMatchObject({
			finalPriceCents: 2000,
			codeError: "Ce code ne s'applique pas à cet article",
		});
	});

	it("un code inconnu n'empêche pas d'afficher les prix", async () => {
		const user = await createTestUser();
		await pack();
		const [q] = await service.quotePacks(user.id, "NOPE");
		expect(q).toMatchObject({ finalPriceCents: 1000, codeError: "Code promo invalide ou expiré" });
	});
});
