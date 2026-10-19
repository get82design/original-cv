import { strToU8, zipSync } from "fflate";
import { exportUserData } from "./exportUserData";

/** Télécharge un fichier stocké (PDF) ; null si indisponible. Injectable pour les tests. */
export type FetchStoredFile = (url: string) => Promise<Uint8Array | null>;

const defaultFetchStoredFile: FetchStoredFile = async (url) => {
	const base = process.env.NEXTAUTH_URL ?? "http://localhost:3001";
	try {
		const res = await fetch(new URL(url, base));
		if (!res.ok) return null;
		return new Uint8Array(await res.arrayBuffer());
	} catch {
		return null;
	}
};

function safeFileName(title: string): string {
	const cleaned = title
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-zA-Z0-9-_]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 60);
	return cleaned || "cv";
}

/**
 * Export RGPD en ZIP : `donnees.json` (tout) + `cv/*.pdf` (dernier PDF généré de chaque CV).
 * Un PDF introuvable n'empêche pas l'export : il est listé dans `LISEZMOI.txt`.
 */
export async function buildUserDataZip(
	userId: string,
	fetchStoredFile: FetchStoredFile = defaultFetchStoredFile,
): Promise<Uint8Array> {
	const data = await exportUserData(userId);
	const files: Record<string, Uint8Array> = {
		"donnees.json": strToU8(JSON.stringify(data, null, 2)),
	};
	const missing: string[] = [];

	for (const cv of data.cvs) {
		if (!cv.pdfUrl) continue;
		const bytes = await fetchStoredFile(cv.pdfUrl);
		if (bytes) {
			files[`cv/${safeFileName(cv.title)}-${cv.id}.pdf`] = bytes;
		} else {
			missing.push(cv.title);
		}
	}

	const readme = [
		"Export de vos données personnelles.",
		"- donnees.json : compte, profil, CV (contenu et mise en page), achats, historique et résultats IA conservés.",
		"- cv/ : dernier PDF généré de chaque CV.",
		...(missing.length ? ["", `PDF non récupérables : ${missing.join(", ")}`] : []),
	].join("\n");
	files["LISEZMOI.txt"] = strToU8(readme);

	return zipSync(files, { level: 6 });
}
