import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { buildUserDataZip } from "../../../src/services/user/exportUserDataZip";
import { createTestUser } from "../../utils/create-test-user";
import { createTestProfile } from "../../utils/create-test-profile";
import { createTestTemplate } from "../../utils/create-test-template";
import { createCV } from "../../utils/create-test-cv-full-flow";

describe("buildUserDataZip", () => {
	it("contient donnees.json et le PDF de chaque CV", async () => {
		const user = await createTestUser();
		await createTestProfile(user.id, "Ada", "Lovelace");
		const template = await createTestTemplate();
		const cv = await createCV(user.id, template.id);
		await prismaTest.cV.update({ where: { id: cv.id }, data: { pdfUrl: "/uploads/x.pdf" } });

		const zip = unzipSync(
			await buildUserDataZip(user.id, async () => new Uint8Array([37, 80, 68, 70])),
		);

		const json = JSON.parse(strFromU8(zip["donnees.json"] as Uint8Array));
		expect(json.account.email).toBe(user.email);
		expect(Object.keys(zip).some((k) => k.startsWith("cv/") && k.endsWith(`-${cv.id}.pdf`))).toBe(
			true,
		);
	});

	it("signale un PDF introuvable sans échouer", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		const cv = await createCV(user.id, template.id);
		await prismaTest.cV.update({ where: { id: cv.id }, data: { pdfUrl: "/uploads/x.pdf" } });

		const zip = unzipSync(await buildUserDataZip(user.id, async () => null));

		expect(Object.keys(zip).some((k) => k.startsWith("cv/"))).toBe(false);
		expect(strFromU8(zip["LISEZMOI.txt"] as Uint8Array)).toContain("PDF non récupérables");
	});
});
