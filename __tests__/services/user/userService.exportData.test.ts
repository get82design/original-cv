import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { NotFoundError } from "../../../src/services/errors";
import { userService } from "../../../src/services/user/userService";
import { createCV } from "../../utils/create-test-cv-full-flow";
import { createTestProfile } from "../../utils/create-test-profile";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

describe("userService.exportData", () => {
	it("exporte profil, CV et historique de l'utilisateur sans secrets", async () => {
		const user = await createTestUser();
		await createTestProfile(user.id, "Ada", "Lovelace");
		const template = await createTestTemplate();
		const cv = await createCV(user.id, template.id);
		await prismaTest.downloadGrant.create({ data: { userId: user.id, reason: "PROFILE_CREATED" } });

		const data = await userService.exportData(user.id);

		expect(data.account.email).toBe(user.email);
		expect(data.account).not.toHaveProperty("password");
		expect(data.profile?.firstName).toBe("Ada");
		expect(data.cvs.map((c) => c.id)).toEqual([cv.id]);
		expect(data.cvs[0]?.templateName).toBe(template.name);
		expect(data.downloadGrants).toHaveLength(1);
	});

	it("n'inclut jamais les données d'un autre utilisateur", async () => {
		const user = await createTestUser();
		const other = await createTestUser();
		await createTestProfile(other.id, "Autre", "Personne");
		const template = await createTestTemplate();
		await createCV(other.id, template.id);

		const data = await userService.exportData(user.id);

		expect(data.profile).toBeNull();
		expect(data.cvs).toHaveLength(0);
	});

	it("inclut les demandes de rétractation, et jamais celles d'un autre utilisateur", async () => {
		const user = await createTestUser();
		const other = await createTestUser();
		await prismaTest.withdrawalRequest.createMany({
			data: [
				{ userId: user.id, idempotencyKey: "k1", email: "ada@test.local", productLabel: "Pack" },
				{ userId: other.id, idempotencyKey: "k2", email: "autre@test.local" },
			],
		});

		const data = await userService.exportData(user.id);

		expect(data.withdrawalRequests).toHaveLength(1);
		expect(data.withdrawalRequests[0]).toMatchObject({
			email: "ada@test.local",
			productLabel: "Pack",
			status: "PENDING",
		});
		expect(data.withdrawalRequests[0]).not.toHaveProperty("idempotencyKey");
	});

	it("inclut les résultats IA conservés, et jamais ceux d'un autre utilisateur", async () => {
		const user = await createTestUser();
		const other = await createTestUser();
		await prismaTest.aiResult.create({
			data: {
				userId: user.id,
				feature: "COVER_LETTER",
				title: "Lettre · Acme",
				payload: { letter: "Madame, Monsieur…", subject: "Candidature" },
			},
		});
		await prismaTest.aiResult.create({
			data: { userId: other.id, feature: "REVIEW_CV", title: "autre", payload: {} },
		});

		const data = await userService.exportData(user.id);

		expect(data.aiResults).toHaveLength(1);
		expect(data.aiResults[0]).toMatchObject({
			feature: "COVER_LETTER",
			title: "Lettre · Acme",
			payload: { subject: "Candidature" },
		});
	});

	it("rejette un utilisateur inconnu", async () => {
		await expect(userService.exportData("inconnu")).rejects.toBeInstanceOf(NotFoundError);
	});
});
