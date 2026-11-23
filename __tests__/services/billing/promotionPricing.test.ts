import { describe, expect, it } from "vitest";
import {
	computePrice,
	discountFor,
	MIN_FINAL_PRICE_CENTS,
	type PricedPromotion,
} from "../../../src/services/billing/promotionPricing";

const pct = (id: string, value: number, scope: PricedPromotion["scope"] = "ITEM") =>
	({
		id,
		name: id,
		scope,
		discountType: "PERCENT",
		discountValue: value,
	}) satisfies PricedPromotion;
const amount = (id: string, value: number, scope: PricedPromotion["scope"] = "ITEM") =>
	({ id, name: id, scope, discountType: "AMOUNT", discountValue: value }) satisfies PricedPromotion;

describe("discountFor", () => {
	it("pourcentage arrondi à l'inférieur (jamais au détriment du catalogue)", () => {
		expect(discountFor(999, { discountType: "PERCENT", discountValue: 10 })).toBe(99);
	});

	it("montant fixe", () => {
		expect(discountFor(1000, { discountType: "AMOUNT", discountValue: 250 })).toBe(250);
	});

	it("laisse au moins le minimum Stripe", () => {
		expect(discountFor(1000, { discountType: "PERCENT", discountValue: 100 })).toBe(
			1000 - MIN_FINAL_PRICE_CENTS,
		);
		expect(discountFor(1000, { discountType: "AMOUNT", discountValue: 5000 })).toBe(
			1000 - MIN_FINAL_PRICE_CENTS,
		);
	});

	it("aucune remise si le prix est déjà au minimum", () => {
		expect(discountFor(MIN_FINAL_PRICE_CENTS, { discountType: "PERCENT", discountValue: 50 })).toBe(
			0,
		);
	});

	it("ignore les valeurs négatives ou hors plage", () => {
		expect(discountFor(1000, { discountType: "AMOUNT", discountValue: -100 })).toBe(0);
		expect(discountFor(1000, { discountType: "PERCENT", discountValue: -5 })).toBe(0);
		expect(discountFor(1000, { discountType: "PERCENT", discountValue: 250 })).toBe(950);
	});
});

describe("computePrice", () => {
	it("sans promo : prix catalogue", () => {
		const q = computePrice({ listPriceCents: 1000, automatic: [] });
		expect(q).toMatchObject({
			finalPriceCents: 1000,
			discountCents: 0,
			promotion: null,
			codeIgnored: false,
		});
	});

	it("prend la meilleure promo automatique, sans cumuler article et site", () => {
		const q = computePrice({
			listPriceCents: 1000,
			automatic: [pct("item", 10), pct("site", 30, "SITE")],
		});
		expect(q.promotion?.id).toBe("site");
		expect(q.finalPriceCents).toBe(700);
	});

	it("le code l'emporte s'il est plus avantageux que l'automatique", () => {
		const q = computePrice({
			listPriceCents: 1000,
			automatic: [pct("site", 10, "SITE")],
			code: pct("code", 25, "CODE"),
		});
		expect(q.promotion?.id).toBe("code");
		expect(q.finalPriceCents).toBe(750);
		expect(q.codeIgnored).toBe(false);
	});

	it("l'automatique l'emporte s'il est plus avantageux : le code est ignoré", () => {
		const q = computePrice({
			listPriceCents: 1000,
			automatic: [pct("site", 40, "SITE")],
			code: pct("code", 25, "CODE"),
		});
		expect(q.promotion?.id).toBe("site");
		expect(q.finalPriceCents).toBe(600);
		expect(q.codeIgnored).toBe(true);
	});

	it("à égalité, l'automatique l'emporte (le code n'est pas consommé)", () => {
		const q = computePrice({
			listPriceCents: 1000,
			automatic: [amount("site", 200, "SITE")],
			code: pct("code", 20, "CODE"),
		});
		expect(q.promotion?.id).toBe("site");
		expect(q.codeIgnored).toBe(true);
	});

	it("un code seul s'applique", () => {
		const q = computePrice({
			listPriceCents: 500,
			automatic: [],
			code: amount("code", 100, "CODE"),
		});
		expect(q).toMatchObject({
			promotion: { id: "code" },
			discountCents: 100,
			finalPriceCents: 400,
		});
	});

	it("un code sans effet (prix au minimum) est signalé comme ignoré", () => {
		const q = computePrice({
			listPriceCents: MIN_FINAL_PRICE_CENTS,
			automatic: [],
			code: pct("code", 50, "CODE"),
		});
		expect(q.promotion).toBeNull();
		expect(q.codeIgnored).toBe(true);
		expect(q.finalPriceCents).toBe(MIN_FINAL_PRICE_CENTS);
	});
});
