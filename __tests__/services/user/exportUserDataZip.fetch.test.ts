import { strFromU8, unzipSync } from "fflate";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { buildUserDataZip } from "../../../src/services/user/exportUserDataZip";
import { createCV } from "../../utils/create-test-cv-full-flow";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

async function userWithCv(opts: { title?: string; pdfUrl?: string | null }) {
	const user = await createTestUser();
	const template = await createTestTemplate();
	const cv = await createCV(user.id, template.id);
	await prismaTest.cV.update({
		where: { id: cv.id },
		data: {
			...(opts.title !== undefined ? { title: opts.title } : {}),
			pdfUrl: opts.pdfUrl ?? null,
		},
	});
	return { user, cv };
}

const pdfBytes = new Uint8Array([37, 80, 68, 70]);

describe("buildUserDataZip — téléchargement par défaut", () => {
	const savedUrl = process.env.NEXTAUTH_URL;

	afterEach(() => {
		vi.unstubAllGlobals();
		if (savedUrl === undefined) delete process.env.NEXTAUTH_URL;
		else process.env.NEXTAUTH_URL = savedUrl;
	});

	it("télécharge le PDF relatif depuis NEXTAUTH_URL", async () => {
		process.env.NEXTAUTH_URL = "https://app.example";
		const fetchMock = vi.fn(async (_url: string | URL) => new Response(pdfBytes, { status: 200 }));
		vi.stubGlobal("fetch", fetchMock);
		const { user, cv } = await userWithCv({ pdfUrl: "/uploads/x.pdf" });

		const zip = unzipSync(await buildUserDataZip(user.id));

		expect(String(fetchMock.mock.calls[0]?.[0])).toBe("https://app.example/uploads/x.pdf");
		const pdf = Object.entries(zip).find(([k]) => k.endsWith(`-${cv.id}.pdf`));
		expect(pdf?.[1]).toEqual(pdfBytes);
	});

	it("repli sur localhost:3001 sans NEXTAUTH_URL", async () => {
		delete process.env.NEXTAUTH_URL;
		const fetchMock = vi.fn(async (_url: string | URL) => new Response(pdfBytes, { status: 200 }));
		vi.stubGlobal("fetch", fetchMock);
		const { user } = await userWithCv({ pdfUrl: "/uploads/x.pdf" });

		await buildUserDataZip(user.id);

		expect(String(fetchMock.mock.calls[0]?.[0])).toBe("http://localhost:3001/uploads/x.pdf");
	});

	it("garde une URL de stockage absolue telle quelle", async () => {
		process.env.NEXTAUTH_URL = "https://app.example";
		const fetchMock = vi.fn(async (_url: string | URL) => new Response(pdfBytes, { status: 200 }));
		vi.stubGlobal("fetch", fetchMock);
		const { user } = await userWithCv({ pdfUrl: "https://r2.example/b/x.pdf" });

		await buildUserDataZip(user.id);

		expect(String(fetchMock.mock.calls[0]?.[0])).toBe("https://r2.example/b/x.pdf");
	});

	it("traite une réponse HTTP en erreur comme un PDF introuvable", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => new Response("nope", { status: 404 })),
		);
		const { user, cv } = await userWithCv({ title: "Mon CV", pdfUrl: "/uploads/x.pdf" });

		const zip = unzipSync(await buildUserDataZip(user.id));

		expect(Object.keys(zip).some((k) => k.endsWith(`-${cv.id}.pdf`))).toBe(false);
		expect(strFromU8(zip["LISEZMOI.txt"] as Uint8Array)).toContain("PDF non récupérables");
	});

	it("traite une erreur réseau comme un PDF introuvable (sans échec)", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				throw new Error("ECONNREFUSED");
			}),
		);
		const { user } = await userWithCv({ pdfUrl: "/uploads/x.pdf" });

		const zip = unzipSync(await buildUserDataZip(user.id));

		expect(zip["donnees.json"]).toBeDefined();
		expect(strFromU8(zip["LISEZMOI.txt"] as Uint8Array)).toContain("PDF non récupérables");
	});
});

describe("buildUserDataZip — contenu", () => {
	it("n'appelle pas le téléchargement pour un CV sans PDF et n'écrit pas de section manquants", async () => {
		const { user } = await userWithCv({ pdfUrl: null });
		const fetchStoredFile = vi.fn(async () => pdfBytes);

		const zip = unzipSync(await buildUserDataZip(user.id, fetchStoredFile));

		expect(fetchStoredFile).not.toHaveBeenCalled();
		expect(Object.keys(zip).some((k) => k.startsWith("cv/"))).toBe(false);
		expect(strFromU8(zip["LISEZMOI.txt"] as Uint8Array)).not.toContain("PDF non récupérables");
	});

	it("assainit le titre du CV dans le nom de fichier", async () => {
		const { user, cv } = await userWithCv({ title: "Ève  d'Été / CV*?", pdfUrl: "/uploads/x.pdf" });

		const zip = unzipSync(await buildUserDataZip(user.id, async () => pdfBytes));

		expect(Object.keys(zip)).toContain(`cv/Eve-d-Ete-CV-${cv.id}.pdf`);
	});

	it("utilise « cv » quand le titre ne contient aucun caractère exploitable", async () => {
		const { user, cv } = await userWithCv({ title: "***", pdfUrl: "/uploads/x.pdf" });

		const zip = unzipSync(await buildUserDataZip(user.id, async () => pdfBytes));

		expect(Object.keys(zip)).toContain(`cv/cv-${cv.id}.pdf`);
	});

	it("tronque un titre très long à 60 caractères", async () => {
		const { user, cv } = await userWithCv({ title: "a".repeat(200), pdfUrl: "/uploads/x.pdf" });

		const zip = unzipSync(await buildUserDataZip(user.id, async () => pdfBytes));

		expect(Object.keys(zip)).toContain(`cv/${"a".repeat(60)}-${cv.id}.pdf`);
	});

	it("liste les titres des PDF introuvables dans LISEZMOI.txt", async () => {
		const { user } = await userWithCv({ title: "Titre manquant", pdfUrl: "/uploads/x.pdf" });

		const zip = unzipSync(await buildUserDataZip(user.id, async () => null));

		expect(strFromU8(zip["LISEZMOI.txt"] as Uint8Array)).toContain(
			"PDF non récupérables : Titre manquant",
		);
	});
});
