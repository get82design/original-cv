import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import {
	AdminPromotionService,
	type PromotionInput,
	promotionState,
} from "../../../src/services/admin/adminPromotionService";
import { NotFoundError, ValidationError } from "../../../src/services/errors";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

const service = new AdminPromotionService();
const DAY = 86_400_000;

const site = (extra: Partial<PromotionInput> = {}): PromotionInput => ({
	name: "Soldes",
	scope: "SITE",
	discountType: "PERCENT",
	discountValue: 20,
	...extra,
});

function pack() {
	return prismaTest.creditPack.create({
		data: { name: "Pack 5", priceCents: 1000, downloadCredits: 5, stripePriceId: "price_p" },
	});
}

describe("adminPromotionService.create — validation", () => {
	it("crée une promo site", async () => {
		const { id } = await service.create(site());
		expect(await prismaTest.promotion.findUnique({ where: { id } })).toMatchObject({
			name: "Soldes",
			scope: "SITE",
			targetKind: null,
			code: null,
			isActive: true,
		});
	});

	it("refuse un nom vide", async () => {
		await expect(service.create(site({ name: "  " }))).rejects.toBeInstanceOf(ValidationError);
	});

	it.each([0, 101, 12.5])("refuse un pourcentage hors 1–100 (%s)", async (discountValue) => {
		await expect(service.create(site({ discountValue }))).rejects.toMatchObject({
			message: "Le pourcentage doit être compris entre 1 et 100",
		});
	});

	it("refuse un montant nul ou excessif", async () => {
		await expect(
			service.create(site({ discountType: "AMOUNT", discountValue: 0 })),
		).rejects.toBeInstanceOf(ValidationError);
		await expect(
			service.create(site({ discountType: "AMOUNT", discountValue: 100_001 })),
		).rejects.toBeInstanceOf(ValidationError);
	});

	it("refuse une fin antérieure ou égale au début", async () => {
		const now = new Date();
		await expect(service.create(site({ startsAt: now, endsAt: now }))).rejects.toMatchObject({
			message: "La date de fin doit être postérieure à la date de début",
		});
	});

	it("refuse des plafonds < 1", async () => {
		await expect(service.create(site({ maxRedemptions: 0 }))).rejects.toBeInstanceOf(
			ValidationError,
		);
		await expect(service.create(site({ maxPerUser: -1 }))).rejects.toBeInstanceOf(ValidationError);
	});
});

describe("adminPromotionService.create — périmètre et code", () => {
	it("ITEM exige un type d'article puis un article précis (sauf emplacement CV)", async () => {
		await expect(service.create(site({ scope: "ITEM" }))).rejects.toBeInstanceOf(ValidationError);
		await expect(
			service.create(site({ scope: "ITEM", targetKind: "CREDIT_PACK" })),
		).rejects.toBeInstanceOf(ValidationError);
		await expect(
			service.create(site({ scope: "ITEM", targetKind: "CV_SLOT" })),
		).resolves.toHaveProperty("id");
	});

	it("ITEM sur un pack ou un template existant", async () => {
		const p = await pack();
		const t = await createTestTemplate();
		await expect(
			service.create(site({ scope: "ITEM", targetKind: "CREDIT_PACK", targetId: p.id })),
		).resolves.toHaveProperty("id");
		await expect(
			service.create(site({ scope: "ITEM", targetKind: "TEMPLATE_UNLOCK", targetId: t.id })),
		).resolves.toHaveProperty("id");
	});

	it("refuse un article inconnu, un id sans type, ou un id sur l'emplacement CV", async () => {
		await expect(
			service.create(site({ scope: "ITEM", targetKind: "CREDIT_PACK", targetId: "nope" })),
		).rejects.toMatchObject({ message: "L'article visé est introuvable" });
		await expect(service.create(site({ targetId: "x" }))).rejects.toBeInstanceOf(ValidationError);
		await expect(
			service.create(site({ scope: "ITEM", targetKind: "CV_SLOT", targetId: "x" })),
		).rejects.toBeInstanceOf(ValidationError);
	});

	it("CODE : normalisé en majuscules, format contrôlé", async () => {
		const { id } = await service.create(site({ scope: "CODE", code: " welcome 10 " }));
		expect((await prismaTest.promotion.findUnique({ where: { id } }))?.code).toBe("WELCOME10");
		for (const code of ["", "ab", "ÉTÉ-2026", "a".repeat(41)]) {
			await expect(service.create(site({ scope: "CODE", code }))).rejects.toBeInstanceOf(
				ValidationError,
			);
		}
	});

	it("refuse un code en doublon, et un code sur une promo non CODE", async () => {
		await service.create(site({ scope: "CODE", code: "DUP10" }));
		await expect(service.create(site({ scope: "CODE", code: "dup10" }))).rejects.toMatchObject({
			message: "Ce code promo existe déjà",
		});
		await expect(service.create(site({ scope: "SITE", code: "NOPE10" }))).rejects.toBeInstanceOf(
			ValidationError,
		);
	});
});

describe("adminPromotionService.update", () => {
	it("désactive puis réactive", async () => {
		const { id } = await service.create(site());
		await service.update(id, { isActive: false });
		expect((await prismaTest.promotion.findUnique({ where: { id } }))?.isActive).toBe(false);
		await service.update(id, { isActive: true });
		expect((await prismaTest.promotion.findUnique({ where: { id } }))?.isActive).toBe(true);
	});

	it("modifie un champ en gardant les autres, et revalide l'ensemble", async () => {
		const { id } = await service.create(site({ maxPerUser: 2 }));
		await service.update(id, { discountValue: 30 });
		expect(await prismaTest.promotion.findUnique({ where: { id } })).toMatchObject({
			discountValue: 30,
			maxPerUser: 2,
		});
		await expect(service.update(id, { discountValue: 500 })).rejects.toBeInstanceOf(
			ValidationError,
		);
		await expect(
			service.update(id, { startsAt: new Date(Date.now() + DAY), endsAt: new Date() }),
		).rejects.toBeInstanceOf(ValidationError);
	});

	it("null efface un plafond ou une date", async () => {
		const { id } = await service.create(
			site({ maxRedemptions: 5, endsAt: new Date(Date.now() + DAY) }),
		);
		await service.update(id, { maxRedemptions: null, endsAt: null });
		expect(await prismaTest.promotion.findUnique({ where: { id } })).toMatchObject({
			maxRedemptions: null,
			endsAt: null,
		});
	});

	it("promo inconnue : NotFound ; code déjà pris : erreur explicite", async () => {
		await expect(service.update("nope", { name: "x" })).rejects.toBeInstanceOf(NotFoundError);
		await service.create(site({ scope: "CODE", code: "TAKEN10" }));
		const { id } = await service.create(site({ scope: "CODE", code: "OTHER10" }));
		await expect(service.update(id, { code: "taken10" })).rejects.toMatchObject({
			message: "Ce code promo existe déjà",
		});
	});

	it("le type de promo ne change pas", async () => {
		const { id } = await service.create(site());
		await service.update(id, { name: "Autre" });
		expect((await prismaTest.promotion.findUnique({ where: { id } }))?.scope).toBe("SITE");
	});
});

describe("promotionState", () => {
	const now = new Date("2026-11-09T12:00:00Z");
	it("désactivée, programmée, expirée, active", () => {
		expect(promotionState({ isActive: false, startsAt: null, endsAt: null }, now)).toBe("INACTIVE");
		expect(
			promotionState(
				{ isActive: true, startsAt: new Date(now.getTime() + DAY), endsAt: null },
				now,
			),
		).toBe("SCHEDULED");
		expect(promotionState({ isActive: true, startsAt: null, endsAt: now }, now)).toBe("EXPIRED");
		expect(promotionState({ isActive: true, startsAt: now, endsAt: null }, now)).toBe("ACTIVE");
	});
});

describe("adminPromotionService.list — stats d'usage", () => {
	async function order(
		userId: string,
		promotionId: string,
		status: "PENDING" | "PAID" | "EXPIRED" | "REFUNDED" | "PARTIALLY_REFUNDED",
		amountCents = 800,
		discountCents = 200,
	) {
		await prismaTest.order.create({
			data: {
				userId,
				promotionId,
				status,
				productLabel: "Pack",
				amountCents,
				listAmountCents: amountCents + discountCents,
				discountCents,
				stripeSessionId: `cs_${Math.random()}`,
				stripePriceId: "price_x",
			},
		});
	}

	it("liste vide", async () => {
		expect(await service.list()).toEqual([]);
	});

	it("compte les utilisations et totalise remise / encaissé sur les commandes payées", async () => {
		const user = await createTestUser();
		const { id } = await service.create(site());
		await order(user.id, id, "PAID");
		await order(user.id, id, "PAID", 400, 100);
		await order(user.id, id, "PARTIALLY_REFUNDED");
		await order(user.id, id, "PENDING");
		await order(user.id, id, "EXPIRED");
		await order(user.id, id, "REFUNDED");

		const [item] = await service.list();
		expect(item?.stats).toEqual({
			redemptions: 4,
			paidOrders: 3,
			discountCents: 500,
			revenueCents: 2000,
		});
		expect(item?.state).toBe("ACTIVE");
	});

	it("ne mélange pas les stats de deux promos, et résout le nom de l'article visé", async () => {
		const user = await createTestUser();
		const p = await pack();
		const a = await service.create(
			site({ name: "A", scope: "ITEM", targetKind: "CREDIT_PACK", targetId: p.id }),
		);
		const b = await service.create(site({ name: "B" }));
		await order(user.id, a.id, "PAID");

		const items = await service.list();
		const ia = items.find((i) => i.id === a.id);
		const ib = items.find((i) => i.id === b.id);
		expect(ia).toMatchObject({ targetLabel: "Pack 5", stats: { paidOrders: 1 } });
		expect(ib?.stats).toEqual({ redemptions: 0, paidOrders: 0, discountCents: 0, revenueCents: 0 });
	});
});
