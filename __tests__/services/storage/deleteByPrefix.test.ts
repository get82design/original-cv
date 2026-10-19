import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocalPreviewStorage } from "../../../src/services/storage/previewStorage";
import { R2PreviewStorage } from "../../../src/services/storage/r2PreviewStorage";
import { sanitizeDeletePrefix } from "../../../src/services/storage/storagePrefix";

describe("sanitizeDeletePrefix", () => {
	it("accepte un préfixe utilisateur ou CV", () => {
		expect(sanitizeDeletePrefix("user12345/")).toBe("user12345/");
		expect(sanitizeDeletePrefix("/user12345/cv123456-")).toBe("user12345/cv123456-");
	});

	it("refuse vide, trop court, traversal et double slash (jamais tout le stockage)", () => {
		for (const bad of ["", "/", "a/", "../x/y/z/w", "user12345//x", "..", "abc"]) {
			expect(() => sanitizeDeletePrefix(bad)).toThrow(/Invalid preview storage prefix/);
		}
	});
});

describe("LocalPreviewStorage.deleteByPrefix", () => {
	let root: string;
	let storage: LocalPreviewStorage;

	beforeEach(async () => {
		root = await mkdtemp(path.join(tmpdir(), "cv-prefix-"));
		storage = new LocalPreviewStorage(root, "/uploads/cv-previews");
	});

	afterEach(async () => {
		await rm(root, { recursive: true, force: true });
	});

	async function put(key: string) {
		await storage.put({ key, body: Buffer.from("x"), contentType: "application/pdf" });
	}

	it("supprime les aperçus et toutes les versions d'un CV, pas les autres CV", async () => {
		await put("user12345/cvAAAAAA-with.jpg");
		await put("user12345/cvAAAAAA-clean.jpg");
		await put("user12345/cvAAAAAA-v1.pdf");
		await put("user12345/cvAAAAAA-v2.pdf");
		await put("user12345/cvBBBBBB-v1.pdf");

		await storage.deleteByPrefix("user12345/cvAAAAAA-");

		expect(await readdir(path.join(root, "user12345"))).toEqual(["cvBBBBBB-v1.pdf"]);
	});

	it("supprime tout le dossier utilisateur et pas celui d'un autre", async () => {
		await put("user12345/cvAAAAAA-v1.pdf");
		await put("user12345/cvBBBBBB-v3.pdf");
		await put("user67890/cvCCCCCC-v1.pdf");

		await storage.deleteByPrefix("user12345/");

		expect(await readdir(root)).toEqual(["user67890"]);
	});

	it("ne plante pas si rien n'existe", async () => {
		await expect(storage.deleteByPrefix("inconnu12/")).resolves.toBeUndefined();
		await mkdir(path.join(root, "vide1234"));
		await writeFile(path.join(root, "vide1234", "autre.txt"), "x");
		await expect(storage.deleteByPrefix("vide1234/zzz-")).resolves.toBeUndefined();
		expect(await readdir(path.join(root, "vide1234"))).toEqual(["autre.txt"]);
	});

	it("refuse un préfixe dangereux sans rien supprimer", async () => {
		await put("user12345/cvAAAAAA-v1.pdf");
		await expect(storage.deleteByPrefix("../")).rejects.toThrow(/Invalid preview storage prefix/);
		await expect(storage.deleteByPrefix("")).rejects.toThrow(/Invalid preview storage prefix/);
		expect(await readdir(root)).toEqual(["user12345"]);
	});
});

describe("R2PreviewStorage.deleteByPrefix", () => {
	const config = {
		accessKeyId: "ak",
		secretAccessKey: "sk",
		endpoint: "https://example.r2.cloudflarestorage.com",
		bucket: "my-bucket",
		publicUrl: "https://cdn.example.com",
	};

	it("liste avec le préfixe, supprime par lots et suit la pagination", async () => {
		const send = vi
			.fn()
			.mockResolvedValueOnce({
				Contents: [
					{ Key: "cv-previews/user12345/a-v1.pdf" },
					{ Key: "cv-previews/user12345/a-v2.pdf" },
				],
				IsTruncated: true,
				NextContinuationToken: "tok2",
			})
			.mockResolvedValueOnce({}) // DeleteObjects page 1
			.mockResolvedValueOnce({
				Contents: [{ Key: "cv-previews/user12345/b-with.jpg" }],
				IsTruncated: false,
			})
			.mockResolvedValueOnce({}); // DeleteObjects page 2
		const storage = new R2PreviewStorage(config, { send } as never);

		await storage.deleteByPrefix("user12345/");

		expect(send).toHaveBeenCalledTimes(4);
		expect(send.mock.calls[0]?.[0].input).toMatchObject({
			Bucket: "my-bucket",
			Prefix: "cv-previews/user12345/",
		});
		expect(send.mock.calls[1]?.[0].input.Delete.Objects).toEqual([
			{ Key: "cv-previews/user12345/a-v1.pdf" },
			{ Key: "cv-previews/user12345/a-v2.pdf" },
		]);
		expect(send.mock.calls[2]?.[0].input.ContinuationToken).toBe("tok2");
		expect(send.mock.calls[3]?.[0].input.Delete.Objects).toEqual([
			{ Key: "cv-previews/user12345/b-with.jpg" },
		]);
	});

	it("ne supprime rien hors du préfixe demandé", async () => {
		const send = vi.fn().mockResolvedValueOnce({
			Contents: [{ Key: "cv-previews/autre/x.pdf" }],
			IsTruncated: false,
		});
		const storage = new R2PreviewStorage(config, { send } as never);

		await storage.deleteByPrefix("user12345/");

		expect(send).toHaveBeenCalledTimes(1);
	});

	it("remonte une suppression incomplète et refuse un préfixe dangereux", async () => {
		const send = vi
			.fn()
			.mockResolvedValueOnce({
				Contents: [{ Key: "cv-previews/user12345/a.pdf" }],
				IsTruncated: false,
			})
			.mockResolvedValueOnce({ Errors: [{ Key: "cv-previews/user12345/a.pdf" }] });
		const storage = new R2PreviewStorage(config, { send } as never);

		await expect(storage.deleteByPrefix("user12345/")).rejects.toThrow(/incomplète/);
		await expect(storage.deleteByPrefix("")).rejects.toThrow(/Invalid preview storage prefix/);
	});
});
