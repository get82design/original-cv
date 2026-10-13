import { beforeEach, describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { templateAccessService } from "../../../src/services/commons/templateAccessService";
import { cvSaveService } from "../../../src/services/cv/cvSaveService";
import { ForbiddenError } from "../../../src/services/errors";
import { FakePdfProvider } from "../../../src/services/pdf/fakePdfProvider";
import { PdfJobService } from "../../../src/services/pdf/pdfJobService";
import type { CvSaveInput } from "../../../src/services/schemas/cvSave.schema";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

const layoutWithSecondaryFont = {
	layout: {
		typography: {
			fontFamily: "inter",
			secondaryFont: "fraunces",
			secondaryFontTargets: ["sectionTitle"],
		},
	},
	defaultStyles: { primaryColor: { name: "emerald", primary: "-600" }, slugTemplate: "test" },
};

const layoutPlain = {
	layout: { typography: { fontFamily: "inter" } },
	defaultStyles: { primaryColor: { name: "emerald", primary: "-600" }, slugTemplate: "test" },
};

function saveInput(templateId: string, extra: Record<string, unknown> = {}): CvSaveInput {
	return {
		templateId,
		title: "CV gating",
		datas: { header: { title: "John Doe", prenom: "John", nom: "Doe" } },
		modules: [],
		...extra,
	} as CvSaveInput;
}

async function createTemplate(opts: { isPremium: boolean; capabilities?: string[] | null }) {
	const base = await createTestTemplate("Gating");
	return prismaTest.cVTemplate.update({
		where: { id: base.id },
		data: {
			isPremium: opts.isPremium,
			// undefined = on laisse null en base (toutes les options pour un premium)
			...(opts.capabilities !== undefined && opts.capabilities !== null
				? { capabilities: opts.capabilities }
				: {}),
		},
	});
}

describe("templateAccessService.assertLayoutAllowed", () => {
	it("refuse la deuxième police sur un template gratuit", async () => {
		const free = await createTemplate({ isPremium: false });

		const attempt = templateAccessService.assertLayoutAllowed(free.id, layoutWithSecondaryFont);
		await expect(attempt).rejects.toBeInstanceOf(ForbiddenError);
		await expect(attempt).rejects.toMatchObject({ code: "OPTION_PREMIUM_LOCKED" });
	});

	it("accepte la deuxième police sur un premium sans liste (toutes les options)", async () => {
		const premium = await createTemplate({ isPremium: true });
		await expect(
			templateAccessService.assertLayoutAllowed(premium.id, layoutWithSecondaryFont),
		).resolves.toBeUndefined();
	});

	it("accepte quand la liste contient l'option, refuse quand elle est vide", async () => {
		const allowed = await createTemplate({ isPremium: true, capabilities: ["secondaryFont"] });
		const empty = await createTemplate({ isPremium: true, capabilities: [] });

		await expect(
			templateAccessService.assertLayoutAllowed(allowed.id, layoutWithSecondaryFont),
		).resolves.toBeUndefined();
		await expect(
			templateAccessService.assertLayoutAllowed(empty.id, layoutWithSecondaryFont),
		).rejects.toMatchObject({ code: "OPTION_PREMIUM_LOCKED" });
	});

	it("n'interdit rien sans option premium ni sans layoutGeneral", async () => {
		const free = await createTemplate({ isPremium: false });
		await expect(
			templateAccessService.assertLayoutAllowed(free.id, layoutPlain),
		).resolves.toBeUndefined();
		await expect(
			templateAccessService.assertLayoutAllowed(free.id, undefined),
		).resolves.toBeUndefined();
	});
});

describe("cvSaveService.save : gating des options premium", () => {
	it("refuse la deuxième police sur un template gratuit (requête manuelle)", async () => {
		const user = await createTestUser();
		const free = await createTemplate({ isPremium: false });

		await expect(
			cvSaveService.save(user.id, saveInput(free.id, { layoutGeneral: layoutWithSecondaryFont })),
		).rejects.toMatchObject({ code: "OPTION_PREMIUM_LOCKED" });
		expect(await prismaTest.cV.count({ where: { userId: user.id } })).toBe(0);
	});

	it("enregistre la deuxième police sur un template premium", async () => {
		const user = await createTestUser();
		const premium = await createTemplate({ isPremium: true });

		const saved = await cvSaveService.save(
			user.id,
			saveInput(premium.id, { layoutGeneral: layoutWithSecondaryFont }),
		);

		const stored = await prismaTest.cV.findUnique({ where: { id: saved.id } });
		const storedLayout = stored?.layoutGeneral as typeof layoutWithSecondaryFont | undefined;
		expect(storedLayout?.layout.typography.secondaryFont).toBe("fraunces");
	});

	it("refuse de basculer vers un template gratuit en gardant la deuxième police stockée", async () => {
		const user = await createTestUser();
		const premium = await createTemplate({ isPremium: true });
		const free = await createTemplate({ isPremium: false });
		const saved = await cvSaveService.save(
			user.id,
			saveInput(premium.id, { layoutGeneral: layoutWithSecondaryFont }),
		);

		// Le client ne renvoie pas le layout : le layout déjà stocké est contrôlé.
		await expect(
			cvSaveService.save(user.id, saveInput(free.id, { cvId: saved.id })),
		).rejects.toMatchObject({ code: "OPTION_PREMIUM_LOCKED" });

		const after = await prismaTest.cV.findUnique({ where: { id: saved.id } });
		expect(after?.templateId).toBe(premium.id);
	});

	it("accepte le basculement vers un template gratuit avec un layout sans option premium", async () => {
		const user = await createTestUser();
		const premium = await createTemplate({ isPremium: true });
		const free = await createTemplate({ isPremium: false });
		const saved = await cvSaveService.save(
			user.id,
			saveInput(premium.id, { layoutGeneral: layoutWithSecondaryFont }),
		);

		const switched = await cvSaveService.save(
			user.id,
			saveInput(free.id, { cvId: saved.id, layoutGeneral: layoutPlain }),
		);
		expect(switched.templateId).toBe(free.id);
	});
});

describe("PdfJobService.start : gating des options premium", () => {
	beforeEach(() => {
		process.env.NEXTAUTH_SECRET ??= "test-secret-gating";
		process.env.NEXTAUTH_URL ??= "http://localhost:3001";
		process.env.PDF_PROVIDER = "fake";
	});

	async function seedCvWithLayout(templateId: string, layoutGeneral: unknown) {
		const user = await createTestUser();
		await prismaTest.user.update({
			where: { id: user.id },
			data: { freeDownloadsRemaining: 2, downloadCredits: 2 },
		});
		const cv = await prismaTest.cV.create({
			data: { title: "CV PDF", userId: user.id, templateId, layoutGeneral: layoutGeneral as never },
		});
		return { user, cv };
	}

	it("refuse le téléchargement d'un CV gratuit portant une option premium", async () => {
		const free = await createTemplate({ isPremium: false });
		const { user, cv } = await seedCvWithLayout(free.id, layoutWithSecondaryFont);
		const service = new PdfJobService(() => new FakePdfProvider());

		await expect(
			service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" }),
		).rejects.toMatchObject({ code: "OPTION_PREMIUM_LOCKED" });
		expect(await prismaTest.pdfJob.count({ where: { cvId: cv.id } })).toBe(0);
	});

	it("autorise le téléchargement d'un template premium débloqué avec l'option", async () => {
		const premium = await createTemplate({ isPremium: true });
		const { user, cv } = await seedCvWithLayout(premium.id, layoutWithSecondaryFont);
		await prismaTest.unlockedTemplate.create({
			data: { userId: user.id, templateId: premium.id, method: "GIFT" },
		});
		const service = new PdfJobService(() => new FakePdfProvider());

		const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });
		expect(jobId).toBeTruthy();
	});
});
