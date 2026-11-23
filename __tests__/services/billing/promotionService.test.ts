import { describe, expect, it } from "vitest";
import type { Prisma } from "../../../generated/prisma/client";
import { prismaTest } from "../../../lib/prismaTest";
import {
	normalizePromoCode,
	PromotionService,
} from "../../../src/services/billing/promotionService";
import { ValidationError } from "../../../src/services/errors";
import { createTestUser } from "../../utils/create-test-user";

const service = new PromotionService();
const NOW = new Date("2026-11-09T12:00:00Z");
const DAY = 86_400_000;

function promo(data: Partial<Prisma.PromotionUncheckedCreateInput> = {}) {
	return prismaTest.promotion.create({
		data: {
			name: "Promo test",
			scope: "SITE",
			discountType: "PERCENT",
			discountValue: 20,
			...data,
		},
	});
}

function quote(userId: string, extra: Partial<Parameters<PromotionService["quote"]>[0]> = {}) {
	return service.quote({
		kind: "CREDIT_PACK",
		itemId: "pack_1",
		listPriceCents: 1000,
		userId,
		now: NOW,
		...extra,
	});
}

async function order(
	userId: string,
	promotionId: string,
	status: "PENDING" | "PAID" | "EXPIRED" | "REFUNDED" | "PARTIALLY_REFUNDED",
) {
	await prismaTest.order.create({
		data: {
			userId,
			promotionId,
			status,
			productLabel: "Pack",
			amountCents: 800,
			stripeSessionId: `cs_${Math.random()}`,
			stripePriceId: "price_x",
		},
	});
}

describe("normalizePromoCode", () => {
	it("met en majuscules et retire les espaces", () => {
		expect(normalizePromoCode(" welcome 10 ")).toBe("WELCOME10");
	});
});

describe("promotionService.quote — promos automatiques", () => {
	it("sans promo : prix catalogue", async () => {
		const user = await createTestUser();
		const q = await quote(user.id);
		expect(q).toMatchObject({ finalPriceCents: 1000, promotionId: null });
	});

	it("promo site active", async () => {
		const user = await createTestUser();
		const p = await promo();
		const q = await quote(user.id);
		expect(q).toMatchObject({ finalPriceCents: 800, discountCents: 200, promotionId: p.id });
	});

	it("ignore une promo désactivée, pas commencée ou expirée", async () => {
		const user = await createTestUser();
		await promo({ isActive: false });
		await promo({ startsAt: new Date(NOW.getTime() + DAY) });
		await promo({ endsAt: new Date(NOW.getTime() - DAY) });
		expect((await quote(user.id)).promotionId).toBeNull();
	});

	it("la fin est exclusive, le début inclusif", async () => {
		const user = await createTestUser();
		await promo({ endsAt: NOW });
		expect((await quote(user.id)).promotionId).toBeNull();
		const p = await promo({ startsAt: NOW });
		expect((await quote(user.id)).promotionId).toBe(p.id);
	});

	it("respecte le périmètre : type d'article et article précis", async () => {
		const user = await createTestUser();
		await promo({ scope: "ITEM", targetKind: "TEMPLATE_UNLOCK" });
		await promo({ scope: "ITEM", targetKind: "CREDIT_PACK", targetId: "autre_pack" });
		expect((await quote(user.id)).promotionId).toBeNull();

		const ok = await promo({ scope: "ITEM", targetKind: "CREDIT_PACK", targetId: "pack_1" });
		expect((await quote(user.id)).promotionId).toBe(ok.id);
	});

	it("garde la meilleure remise entre article et site", async () => {
		const user = await createTestUser();
		await promo({ discountValue: 10 });
		const item = await promo({
			scope: "ITEM",
			targetKind: "CREDIT_PACK",
			targetId: "pack_1",
			discountValue: 35,
		});
		const q = await quote(user.id);
		expect(q.promotionId).toBe(item.id);
		expect(q.finalPriceCents).toBe(650);
	});

	it("une promo automatique au plafond global atteint est ignorée sans erreur", async () => {
		const user = await createTestUser();
		const other = await createTestUser();
		const p = await promo({ maxRedemptions: 1 });
		await order(other.id, p.id, "PAID");
		expect(await quote(user.id)).toMatchObject({ promotionId: null, finalPriceCents: 1000 });
	});

	it("plafond par compte : atteint pour ce compte, pas pour un autre", async () => {
		const user = await createTestUser();
		const other = await createTestUser();
		const p = await promo({ maxPerUser: 1 });
		await order(user.id, p.id, "PAID");
		expect((await quote(user.id)).promotionId).toBeNull();
		expect((await quote(other.id)).promotionId).toBe(p.id);
	});
});

describe("promotionService.quote — plafonds (statuts de commande)", () => {
	it.each([
		["PENDING", true],
		["PAID", true],
		["PARTIALLY_REFUNDED", true],
		["EXPIRED", false],
		["REFUNDED", false],
	] as const)("commande %s consomme le plafond : %s", async (status, consumes) => {
		const user = await createTestUser();
		const other = await createTestUser();
		const p = await promo({ maxRedemptions: 1 });
		await order(other.id, p.id, status);
		const q = await quote(user.id);
		expect(q.promotionId).toBe(consumes ? null : p.id);
	});
});

describe("promotionService.quote — code promo", () => {
	it("applique un code (insensible à la casse et aux espaces)", async () => {
		const user = await createTestUser();
		const p = await promo({ scope: "CODE", code: "WELCOME10", discountValue: 25 });
		const q = await quote(user.id, { code: " welcome10 " });
		expect(q).toMatchObject({ promotionId: p.id, finalPriceCents: 750 });
	});

	it("un code vide est ignoré", async () => {
		const user = await createTestUser();
		expect((await quote(user.id, { code: "  " })).promotionId).toBeNull();
	});

	it("refuse un code inconnu, désactivé ou expiré avec le même message", async () => {
		const user = await createTestUser();
		await promo({ scope: "CODE", code: "OFF", isActive: false });
		await promo({ scope: "CODE", code: "OLD", endsAt: new Date(NOW.getTime() - DAY) });
		for (const code of ["NOPE", "OFF", "OLD"]) {
			await expect(quote(user.id, { code })).rejects.toMatchObject({
				message: "Code promo invalide ou expiré",
			});
		}
	});

	it("un code ne peut pas être obtenu en passant le nom d'une promo automatique", async () => {
		const user = await createTestUser();
		await promo({ scope: "SITE", code: "SNEAKY" });
		await expect(quote(user.id, { code: "SNEAKY" })).rejects.toBeInstanceOf(ValidationError);
	});

	it("refuse un code hors périmètre", async () => {
		const user = await createTestUser();
		await promo({ scope: "CODE", code: "TPL", targetKind: "TEMPLATE_UNLOCK" });
		await expect(quote(user.id, { code: "TPL" })).rejects.toMatchObject({
			message: "Ce code ne s'applique pas à cet article",
		});
	});

	it("refuse un code épuisé (plafond global)", async () => {
		const user = await createTestUser();
		const other = await createTestUser();
		const p = await promo({ scope: "CODE", code: "ONCE", maxRedemptions: 1 });
		await order(other.id, p.id, "PAID");
		await expect(quote(user.id, { code: "ONCE" })).rejects.toMatchObject({
			message: "Ce code n'est plus disponible",
		});
	});

	it("refuse un code déjà utilisé par ce compte (plafond par compte)", async () => {
		const user = await createTestUser();
		const p = await promo({ scope: "CODE", code: "PERSO", maxPerUser: 1 });
		await order(user.id, p.id, "PENDING");
		await expect(quote(user.id, { code: "PERSO" })).rejects.toMatchObject({
			message: "Vous avez déjà utilisé ce code",
		});
	});

	it("remboursé intégralement, le code redevient utilisable", async () => {
		const user = await createTestUser();
		const p = await promo({ scope: "CODE", code: "AGAIN", maxPerUser: 1, maxRedemptions: 1 });
		await order(user.id, p.id, "REFUNDED");
		expect((await quote(user.id, { code: "AGAIN" })).promotionId).toBe(p.id);
	});

	it("le code ne se cumule pas : la promo automatique plus avantageuse gagne, sans erreur", async () => {
		const user = await createTestUser();
		const site = await promo({ discountValue: 40 });
		await promo({ scope: "CODE", code: "SMALL", discountValue: 10 });
		const q = await quote(user.id, { code: "SMALL" });
		expect(q).toMatchObject({ promotionId: site.id, finalPriceCents: 600, codeIgnored: true });
	});

	it("le code plus avantageux remplace la promo automatique", async () => {
		const user = await createTestUser();
		await promo({ discountValue: 10 });
		const code = await promo({ scope: "CODE", code: "BIG", discountValue: 50 });
		const q = await quote(user.id, { code: "BIG" });
		expect(q).toMatchObject({ promotionId: code.id, finalPriceCents: 500, codeIgnored: false });
	});
});
