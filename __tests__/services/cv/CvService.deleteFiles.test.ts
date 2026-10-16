import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cvService } from "../../../src/services/cv/cvService";
import { PdfJobService } from "../../../src/services/pdf/pdfJobService";
import { FakePdfProvider } from "../../../src/services/pdf/fakePdfProvider";
import * as previewStorage from "../../../src/services/storage/previewStorage";
import { prismaTest } from "../../../lib/prismaTest";
import { createTestCV } from "../../utils/create-test-cv";

describe("RGPD — fichiers d'un CV", () => {
	let root: string;
	let storage: previewStorage.LocalPreviewStorage;

	beforeEach(async () => {
		process.env.NEXTAUTH_SECRET ??= "test-secret-pdf-job";
		process.env.NEXTAUTH_URL ??= "http://localhost:3001";
		root = await mkdtemp(path.join(tmpdir(), "cv-rgpd-"));
		storage = new previewStorage.LocalPreviewStorage(root, "/uploads/cv-previews");
		vi.spyOn(previewStorage, "getPreviewStorage").mockReturnValue(storage);
	});

	afterEach(async () => {
		vi.restoreAllMocks();
		await rm(root, { recursive: true, force: true });
	});

	async function put(key: string) {
		await storage.put({ key, body: Buffer.from("x"), contentType: "application/pdf" });
	}

	it("supprimer un CV supprime ses aperçus et toutes ses versions de PDF, pas ceux des autres", async () => {
		const { user, cv } = await createTestCV();
		const other = await createTestCV();
		await put(`${user.id}/${cv.id}-with.jpg`);
		await put(`${user.id}/${cv.id}-clean.jpg`);
		await put(`${user.id}/${cv.id}-v1.pdf`);
		await put(`${user.id}/${cv.id}-v2.pdf`);
		await put(`${other.user.id}/${other.cv.id}-v1.pdf`);

		await cvService.delete(cv.id, user.id);

		expect(await prismaTest.cV.findUnique({ where: { id: cv.id } })).toBeNull();
		expect(await readdir(root)).toEqual([other.user.id]);
		expect(await readdir(path.join(root, other.user.id))).toEqual([`${other.cv.id}-v1.pdf`]);
	});

	it("si le stockage échoue, le CV n'est pas supprimé (réessai possible)", async () => {
		const { user, cv } = await createTestCV();
		vi.spyOn(storage, "deleteByPrefix").mockRejectedValueOnce(new Error("stockage KO"));

		await expect(cvService.delete(cv.id, user.id)).rejects.toThrow("stockage KO");
		expect(await prismaTest.cV.findUnique({ where: { id: cv.id } })).not.toBeNull();

		await cvService.delete(cv.id, user.id);
		expect(await prismaTest.cV.findUnique({ where: { id: cv.id } })).toBeNull();
	});

	it("régénérer un PDF supprime la version précédente (une seule version conservée)", async () => {
		const { user, cv } = await createTestCV();
		await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 5 } });
		const service = new PdfJobService(() => new FakePdfProvider());

		const first = await service.start(user.id, { cvId: cv.id, variant: "WITHOUT_LOGO" });
		await service.processJob(first.jobId);
		expect(await readdir(path.join(root, user.id))).toEqual([`${cv.id}-v1.pdf`]);

		const second = await service.start(user.id, { cvId: cv.id, variant: "WITHOUT_LOGO" });
		await service.processJob(second.jobId);

		expect(await readdir(path.join(root, user.id))).toEqual([`${cv.id}-v2.pdf`]);
	});
});
