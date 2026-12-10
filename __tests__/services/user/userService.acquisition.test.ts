import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { ACQUISITION_WINDOW_MS } from "../../../src/services/user/acquisitionSource";
import { userService } from "../../../src/services/user/userService";
import { createTestUser } from "../../utils/create-test-user";

describe("userService.register : source d'acquisition", () => {
	it("enregistre la source nettoyée à l'inscription", async () => {
		const created = await userService.register({
			email: "acq-register@test.com",
			password: "password123",
			acquisition: { source: "LinkedIn", medium: "social", campaign: "lancement" },
		});

		const user = await prismaTest.user.findUniqueOrThrow({ where: { id: created.id } });
		expect(user.acquisitionSource).toBe("linkedin");
		expect(user.acquisitionMedium).toBe("social");
		expect(user.acquisitionCampaign).toBe("lancement");
	});

	it("sans source (ou source invalide), le compte est créé sans attribution", async () => {
		const sans = await userService.register({
			email: "acq-none@test.com",
			password: "password123",
		});
		const invalide = await userService.register({
			email: "acq-invalid@test.com",
			password: "password123",
			acquisition: { source: "<script>" },
		});

		for (const { id } of [sans, invalide]) {
			const user = await prismaTest.user.findUniqueOrThrow({ where: { id } });
			expect(user.acquisitionSource).toBeNull();
			expect(user.acquisitionMedium).toBeNull();
		}
	});
});

describe("userService.recordAcquisition (comptes OAuth)", () => {
	it("pose la source d'un compte tout juste créé", async () => {
		const user = await createTestUser();

		const result = await userService.recordAcquisition(user.id, {
			source: "google.com",
			medium: "referral",
		});

		expect(result).toEqual({ recorded: true });
		const updated = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(updated.acquisitionSource).toBe("google.com");
		expect(updated.acquisitionMedium).toBe("referral");
	});

	it("n'écrase jamais une source déjà posée (première source conservée)", async () => {
		const user = await createTestUser();
		await userService.recordAcquisition(user.id, { source: "linkedin" });

		const result = await userService.recordAcquisition(user.id, { source: "twitter" });

		expect(result).toEqual({ recorded: false });
		const updated = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(updated.acquisitionSource).toBe("linkedin");
	});

	it("ignore un compte ancien : une URL avec UTM ne requalifie pas un utilisateur existant", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({
			where: { id: user.id },
			data: { createdAt: new Date(Date.now() - ACQUISITION_WINDOW_MS - 60_000) },
		});

		const result = await userService.recordAcquisition(user.id, { source: "linkedin" });

		expect(result).toEqual({ recorded: false });
		const updated = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(updated.acquisitionSource).toBeNull();
	});

	it("ignore une source invalide", async () => {
		const user = await createTestUser();

		const result = await userService.recordAcquisition(user.id, { source: "<script>" });

		expect(result).toEqual({ recorded: false });
	});
});
