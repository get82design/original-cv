import { mkdir, readdir, rm, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { R2PreviewStorage, readR2PreviewConfigFromEnv } from "./r2PreviewStorage";
import { sanitizeDeletePrefix } from "./storagePrefix";

/**
 * Stockage des previews CV.
 * - Si R2_* + R2_PUBLIC_URL sont configurés → Cloudflare R2 (S3-compatible).
 * - Sinon → fichiers locaux sous public/uploads (dev / mono-serveur).
 */
export type PreviewPutInput = {
	/** chemin relatif safe, ex. userId/cvId-with.jpg */
	key: string;
	body: Buffer;
	contentType: string;
};

export type PreviewStorage = {
	put(input: PreviewPutInput): Promise<{ publicUrl: string }>;
	/** Supprime si l’URL appartient à ce stockage (sinon no-op). */
	deleteIfManaged(publicUrl: string | null | undefined): Promise<void>;
	/**
	 * Supprime tous les objets dont la clé relative commence par ce préfixe
	 * (ex. `userId/` ou `userId/cvId-`). Les erreurs remontent : l'appelant ne doit pas
	 * croire des fichiers supprimés s'ils ne le sont pas (RGPD).
	 */
	deleteByPrefix(prefix: string): Promise<void>;
};

function resolveLocalRoot(): string {
	if (process.env.PREVIEW_STORAGE_DIR?.trim()) {
		return path.resolve(process.env.PREVIEW_STORAGE_DIR.trim());
	}
	return path.join(process.cwd(), "public", "uploads", "cv-previews");
}

function resolvePublicBase(): string {
	const base = process.env.PREVIEW_PUBLIC_BASE_URL?.trim() || "/uploads/cv-previews";
	return base.replace(/\/$/, "");
}

export class LocalPreviewStorage implements PreviewStorage {
	constructor(
		private readonly rootDir = resolveLocalRoot(),
		private readonly publicBase = resolvePublicBase(),
	) {}

	async put(input: PreviewPutInput): Promise<{ publicUrl: string }> {
		const key = sanitizeKey(input.key);
		const fullPath = path.join(this.rootDir, key);
		await mkdir(path.dirname(fullPath), { recursive: true });
		await writeFile(fullPath, input.body);
		return {
			publicUrl: `${this.publicBase}/${key.replace(/\\/g, "/")}?v=${Date.now()}`,
		};
	}

	async deleteIfManaged(publicUrl: string | null | undefined): Promise<void> {
		if (!publicUrl?.startsWith(`${this.publicBase}/`)) return;
		const key = publicUrl
			.slice(this.publicBase.length + 1)
			.split("?")[0];
		if (!key || key.includes("..")) return;
		const fullPath = path.join(this.rootDir, key);
		try {
			await unlink(fullPath);
		} catch {
			// fichier déjà absent
		}
	}

	async deleteByPrefix(prefix: string): Promise<void> {
		const cleaned = sanitizeDeletePrefix(prefix);
		const slash = cleaned.lastIndexOf("/");
		const dirKey = slash >= 0 ? cleaned.slice(0, slash) : "";
		const namePrefix = cleaned.slice(slash + 1);
		const dirPath = path.join(this.rootDir, dirKey);

		let entries: string[];
		try {
			entries = await readdir(dirPath);
		} catch (err) {
			if ((err as NodeJS.ErrnoException).code === "ENOENT") return;
			throw err;
		}
		await Promise.all(
			entries
				.filter((name) => name.startsWith(namePrefix))
				.map((name) => rm(path.join(dirPath, name), { recursive: true, force: true })),
		);
		// Dossier utilisateur vidé : on ne laisse pas un dossier vide derrière.
		if (namePrefix === "" || (await readdir(dirPath)).length === 0) {
			await rm(dirPath, { recursive: true, force: true });
		}
	}
}

function sanitizeKey(key: string): string {
	const cleaned = key.replace(/\\/g, "/").replace(/^\/+/, "");
	if (!cleaned || cleaned.includes("..") || path.isAbsolute(cleaned)) {
		throw new Error(`Invalid preview storage key: ${key}`);
	}
	return cleaned;
}

let singleton: PreviewStorage | null = null;

export function getPreviewStorage(): PreviewStorage {
	if (!singleton) {
		const isTest = process.env.VITEST === "true" || process.env.NODE_ENV === "test";
		if (isTest) {
			singleton = new LocalPreviewStorage();
		} else {
			const r2 = readR2PreviewConfigFromEnv();
			singleton = r2 ? new R2PreviewStorage(r2) : new LocalPreviewStorage();
		}
	}
	return singleton;
}

/** Tests : réinitialise le singleton (nouveau root / env). */
export function resetPreviewStorageForTests(): void {
	singleton = null;
}
