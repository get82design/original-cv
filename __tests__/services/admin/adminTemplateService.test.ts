import { describe, expect, it } from "vitest";
import { TemplateStyleCategory } from "../../../generated/prisma/enums";
import { prismaTest } from "../../../lib/prismaTest";
import { adminTemplateService } from "../../../src/services/admin/adminTemplateService";
import { NotFoundError, ValidationError } from "../../../src/services/errors";
import { createTestTemplate } from "../../utils/create-test-template";

describe("adminTemplateService", () => {
	it("listTemplates filters by flags and search", async () => {
		const unique = `tpl-filter-${Date.now()}`;
		const template = await createTestTemplate();
		await prismaTest.cVTemplate.update({
			where: { id: template.id },
			data: {
				name: unique,
				isPremium: true,
				isFeatured: true,
				isActive: true,
				styleCategory: TemplateStyleCategory.BOLD,
			},
		});

		const result = await adminTemplateService.listTemplates({
			search: unique,
			isPremium: true,
			isFeatured: true,
			isActive: true,
			styleCategory: TemplateStyleCategory.BOLD,
			page: 1,
			pageSize: 10,
		});

		expect(result.items.some((t) => t.id === template.id)).toBe(true);
		expect(result.items.find((t) => t.id === template.id)?.styleCategory).toBe(
			TemplateStyleCategory.BOLD,
		);
	});

	it("updateCatalog updates styleCategory", async () => {
		const template = await createTestTemplate();
		const updated = await adminTemplateService.updateCatalog(template.id, {
			styleCategory: TemplateStyleCategory.CREATIVE,
		});
		expect(updated.styleCategory).toBe(TemplateStyleCategory.CREATIVE);
	});

	it("updateCatalog lie puis délie le Price Stripe", async () => {
		const template = await createTestTemplate();

		const linked = await adminTemplateService.updateCatalog(template.id, {
			stripePriceId: "  price_abc  ",
		});
		expect(linked.stripePriceId).toBe("price_abc");

		const unlinked = await adminTemplateService.updateCatalog(template.id, {
			stripePriceId: "   ",
		});
		expect(unlinked.stripePriceId).toBeNull();
	});

	it("updateCatalog rejects empty patch", async () => {
		const template = await createTestTemplate();
		await expect(adminTemplateService.updateCatalog(template.id, {})).rejects.toBeInstanceOf(
			ValidationError,
		);
	});

	it("updateCatalog rejects negative prices", async () => {
		const template = await createTestTemplate();
		await expect(
			adminTemplateService.updateCatalog(template.id, {
				priceCents: -1,
			}),
		).rejects.toMatchObject({ message: "priceCents doit être ≥ 0" });
		await expect(
			adminTemplateService.updateCatalog(template.id, {
				priceCredits: -1,
			}),
		).rejects.toMatchObject({ message: "priceCredits doit être ≥ 0" });
	});

	it("updateCatalog rejects unknown template", async () => {
		await expect(
			adminTemplateService.updateCatalog("missing-template", {
				isPremium: true,
			}),
		).rejects.toBeInstanceOf(NotFoundError);
	});

	it("updateCatalog clears invalid unlockGifts to null", async () => {
		const template = await createTestTemplate();
		await prismaTest.cVTemplate.update({
			where: { id: template.id },
			data: { unlockGifts: { downloadCredits: 2 } },
		});

		const updated = await adminTemplateService.updateCatalog(template.id, {
			// parseUnlockGifts returns null for negative values
			unlockGifts: { downloadCredits: -1 },
		});
		expect(updated.unlockGifts).toBeNull();
	});

	it("updateCatalog pose, restreint puis rend toutes les capabilities", async () => {
		const template = await createTestTemplate();
		expect(await adminTemplateService.getTemplate(template.id)).toMatchObject({
			capabilities: null,
		});

		const restricted = await adminTemplateService.updateCatalog(template.id, {
			capabilities: ["secondaryFont", "secondaryFont"],
		});
		expect(restricted.capabilities).toEqual(["secondaryFont"]);

		const none = await adminTemplateService.updateCatalog(template.id, { capabilities: [] });
		expect(none.capabilities).toEqual([]);

		const all = await adminTemplateService.updateCatalog(template.id, { capabilities: null });
		expect(all.capabilities).toBeNull();
	});

	it("updateCatalog accepte capabilities seul comme patch valide", async () => {
		const template = await createTestTemplate();
		await expect(
			adminTemplateService.updateCatalog(template.id, { capabilities: [] }),
		).resolves.toMatchObject({ capabilities: [] });
	});

	it("updateCatalog rejette une option premium inconnue", async () => {
		const template = await createTestTemplate();
		await expect(
			adminTemplateService.updateCatalog(template.id, { capabilities: ["inconnue"] }),
		).rejects.toMatchObject({ message: "Option premium inconnue : inconnue" });
	});

	it("getTemplate throws NotFound", async () => {
		await expect(adminTemplateService.getTemplate("missing-template")).rejects.toBeInstanceOf(
			NotFoundError,
		);
	});
});
