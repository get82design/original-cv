import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { cvSaveService } from "../../../src/services/cv/cvSaveService";
import { profileSaveService } from "../../../src/services/profile/profileSaveService";
import { cvSaveSchema } from "../../../src/services/schemas/cvSave.schema";
import { profileSaveSchema } from "../../../src/services/schemas/profileSave.schema";
import { userService } from "../../../src/services/user/userService";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

const profile = () => profileSaveSchema.parse({ firstName: "Ada", lastName: "Lovelace" });
const cv = (templateId: string, id?: string) =>
	cvSaveSchema.parse({
		...(id ? { cvId: id } : {}),
		templateId,
		title: "CV",
		datas: { header: { title: "Ada" } },
		modules: [],
	});

async function minis(userId: string) {
	const user = await prismaTest.user.findUniqueOrThrow({ where: { id: userId } });
	return user.freeDownloadsRemaining;
}

describe("Minis offerts", () => {
	it("1 pour le profil, 1 pour le premier CV, jamais deux fois", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();

		await profileSaveService.save(user.id, profile());
		expect(await minis(user.id)).toBe(1);
		await profileSaveService.save(user.id, profile());
		expect(await minis(user.id)).toBe(1);

		const saved = await cvSaveService.save(user.id, cv(template.id));
		expect(await minis(user.id)).toBe(2);
		await cvSaveService.save(user.id, cv(template.id, saved.id));
		expect(await minis(user.id)).toBe(2);

		// CV supprimé puis recréé : pas de nouveau cadeau
		await prismaTest.cV.delete({ where: { id: saved.id } });
		await cvSaveService.save(user.id, cv(template.id));
		expect(await minis(user.id)).toBe(2);
	});

	it("deux enregistrements simultanés n'accordent qu'un Mini", async () => {
		const user = await createTestUser();
		await Promise.all([
			userService.grantMilestoneGift(user.id, "PROFILE_CREATED"),
			userService.grantMilestoneGift(user.id, "PROFILE_CREATED"),
		]);
		expect(await minis(user.id)).toBe(1);
	});

	it("un CV refusé ne donne rien", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({ where: { id: user.id }, data: { maxCvs: 0 } });
		const template = await createTestTemplate();

		await expect(cvSaveService.save(user.id, cv(template.id))).rejects.toThrow("Limite de CV");
		expect(await minis(user.id)).toBe(0);
	});
});
