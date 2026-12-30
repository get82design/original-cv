import { describe, expect, it } from "vitest";
import { TemplateStyleCategory } from "../../../generated/prisma/enums";
import {
	buildTemplateMarketingCopy,
	buildTemplateUnlockNotice,
} from "../../../src/features/models-list/templateMarketingCopy";

describe("buildTemplateMarketingCopy", () => {
	it("builds title and description for a free 1-col template", () => {
		const copy = buildTemplateMarketingCopy({
			name: "Oslo",
			columns: 1,
			isPremium: false,
			isFeatured: false,
			styleCategory: TemplateStyleCategory.CLASSIC,
		});
		expect(copy.title).toContain("Oslo");
		expect(copy.description).toContain("1 colonne");
		expect(copy.description).toContain("classique");
		expect(copy.description).toContain("gratuit");
		expect(copy.blurb).toContain("Oslo");
		expect(copy.blurb).toContain("exportez votre CV");
	});

	it("mentions premium and featured", () => {
		const copy = buildTemplateMarketingCopy({
			name: "Berlin",
			columns: 2,
			isPremium: true,
			isFeatured: true,
			styleCategory: TemplateStyleCategory.BOLD,
		});
		expect(copy.description).toContain("2 colonnes");
		expect(copy.description).toContain("audacieux");
		expect(copy.description).toContain("premium");
		expect(copy.blurb).toContain("Mis en avant");
		expect(copy.blurb).not.toContain("exportez");
		expect(copy.blurb).toContain("débloquer");
	});
});

describe("buildTemplateUnlockNotice", () => {
	const premium = {
		isPremium: true,
		isPurchasable: false,
		priceCents: null,
		priceCredits: null,
		isUnlocked: false,
	};

	it("rien à dire pour un modèle gratuit", () => {
		expect(buildTemplateUnlockNotice({ ...premium, isPremium: false })).toBeNull();
	});

	it("premium pas encore en vente : le téléchargement impossible est annoncé", () => {
		expect(buildTemplateUnlockNotice(premium)?.detail).toContain("pas encore en vente");
		// Prix affiché mais sans Price Stripe : pas vendable non plus
		expect(buildTemplateUnlockNotice({ ...premium, priceCents: 499 })?.detail).toContain(
			"pas encore en vente",
		);
	});

	it("annonce les prix disponibles", () => {
		const euros = buildTemplateUnlockNotice({ ...premium, isPurchasable: true, priceCents: 499 });
		expect(euros?.detail).toMatch(/4,99/);
		const both = buildTemplateUnlockNotice({
			...premium,
			isPurchasable: true,
			priceCents: 499,
			priceCredits: 2,
		});
		expect(both?.detail).toMatch(/4,99.* ou 2 Originals/);
	});

	it("déjà débloqué : plus de prix", () => {
		const notice = buildTemplateUnlockNotice({ ...premium, isUnlocked: true, priceCredits: 2 });
		expect(notice?.title).toContain("débloqué");
		expect(notice?.detail).not.toContain("Originals");
	});
});
