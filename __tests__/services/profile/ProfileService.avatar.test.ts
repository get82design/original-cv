import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { profileService } from "../../../src/services/profile/profileService";
import { createTestProfile } from "../../utils/create-test-profile";
import { createTestUser } from "../../utils/create-test-user";

describe("profileService.getAvatar", () => {
	it("renvoie la photo du profil", async () => {
		const user = await createTestUser();
		const profile = await createTestProfile(user.id, "Ada", "Lovelace");
		await prismaTest.profile.update({
			where: { id: profile.id },
			data: { photo: "https://exemple.test/ada.png" },
		});

		expect(await profileService.getAvatar(user.id)).toEqual({
			photo: "https://exemple.test/ada.png",
		});
	});

	it("photo absente ou vide → null", async () => {
		const user = await createTestUser();
		const profile = await createTestProfile(user.id, "Ada", "Lovelace");

		expect(await profileService.getAvatar(user.id)).toEqual({ photo: null });

		await prismaTest.profile.update({ where: { id: profile.id }, data: { photo: "   " } });

		expect(await profileService.getAvatar(user.id)).toEqual({ photo: null });
	});

	it("sans profil → null (pas d'erreur)", async () => {
		const user = await createTestUser();

		expect(await profileService.getAvatar(user.id)).toEqual({ photo: null });
	});

	it("ne renvoie jamais la photo d'un autre utilisateur", async () => {
		const owner = await createTestUser();
		const other = await createTestUser();
		const profile = await createTestProfile(owner.id, "Ada", "Lovelace");
		await prismaTest.profile.update({
			where: { id: profile.id },
			data: { photo: "https://exemple.test/ada.png" },
		});

		expect(await profileService.getAvatar(other.id)).toEqual({ photo: null });
	});
});
