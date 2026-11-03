import { afterEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../../lib/prismaTest";
import { seedTemplates } from "../../../../prisma/seedDatas/cv-template";
import {
	buildGuestPrintCvFormValues,
	buildPrintCvFormValues,
	resolvePrintOrigin,
} from "../../../../src/features/cv-editor/print/buildPrintCvFormValues";
import { guestPdfService } from "../../../../src/services/billing/guestPdfService";
import { createTestCV } from "../../../utils/create-test-cv";
import { createTestUser } from "../../../utils/create-test-user";

describe("resolvePrintOrigin", () => {
	const saved = {
		PDF_PRINT_BASE_URL: process.env.PDF_PRINT_BASE_URL,
		NEXTAUTH_URL: process.env.NEXTAUTH_URL,
	};

	afterEach(() => {
		for (const [k, v] of Object.entries(saved)) {
			if (v === undefined) delete process.env[k];
			else process.env[k] = v;
		}
	});

	function clearEnv() {
		delete process.env.PDF_PRINT_BASE_URL;
		delete process.env.NEXTAUTH_URL;
	}

	it("priorité à PDF_PRINT_BASE_URL, sans slash final", () => {
		process.env.PDF_PRINT_BASE_URL = " https://print.example/ ";
		process.env.NEXTAUTH_URL = "https://auth.example";

		expect(resolvePrintOrigin({ headers: { host: "h" } })).toBe("https://print.example");
	});

	it("sinon NEXTAUTH_URL", () => {
		clearEnv();
		process.env.NEXTAUTH_URL = "https://auth.example/";

		expect(resolvePrintOrigin({ headers: {} })).toBe("https://auth.example");
	});

	it("sinon l'hôte de la requête, en https si x-forwarded-proto=https", () => {
		clearEnv();

		expect(
			resolvePrintOrigin({ headers: { host: "app.example", "x-forwarded-proto": "https" } }),
		).toBe("https://app.example");
		expect(
			resolvePrintOrigin({ headers: { host: ["app.example"], "x-forwarded-proto": ["https"] } }),
		).toBe("https://app.example");
	});

	it("http par défaut pour un autre protocole ou sans en-tête", () => {
		clearEnv();

		expect(resolvePrintOrigin({ headers: { host: "app.example" } })).toBe("http://app.example");
		expect(
			resolvePrintOrigin({ headers: { host: "app.example", "x-forwarded-proto": "ftp" } }),
		).toBe("http://app.example");
	});

	it("repli sur localhost sans env ni host", () => {
		clearEnv();

		expect(resolvePrintOrigin({ headers: {} })).toBe("http://localhost:3001");
		expect(resolvePrintOrigin({ headers: { host: "  " } })).toBe("http://localhost:3001");
	});
});

describe("buildPrintCvFormValues", () => {
	it("NOT_FOUND pour un CV inconnu", async () => {
		await expect(
			buildPrintCvFormValues({ cvId: "inconnu", userId: "u", printOrigin: "https://o" }),
		).rejects.toMatchObject({ message: expect.stringContaining("inconnu") });
	});

	it("refuse un CV appartenant à un autre utilisateur", async () => {
		const { cv } = await createTestCV();
		const other = await createTestUser();

		await expect(
			buildPrintCvFormValues({ cvId: cv.id, userId: other.id, printOrigin: "https://o" }),
		).rejects.toMatchObject({ message: "CV non autorisé pour ce token." });
	});

	it("rend le CV du propriétaire en JSON pur", async () => {
		const { cv, user, template } = await createTestCV();
		const seed = seedTemplates[0]!;
		await prismaTest.cVTemplate.update({
			where: { id: template.id },
			data: { structure: seed.structure as never, defaultStyles: seed.defaultStyles as never },
		});

		const form = await buildPrintCvFormValues({
			cvId: cv.id,
			userId: user.id,
			printOrigin: "https://o",
		});

		expect(form.cvId ?? cv.id).toBe(cv.id);
		expect(form.templateId).toBeTruthy();
		expect(JSON.parse(JSON.stringify(form))).toEqual(form);
	});
});

describe("buildGuestPrintCvFormValues", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("sérialise le snapshot et absolutise les chemins relatifs", async () => {
		vi.spyOn(guestPdfService, "getPrintSnapshot").mockResolvedValue({
			photo: "/img/p.png",
			createdAt: new Date("2024-01-01T00:00:00.000Z"),
		});

		const out = await buildGuestPrintCvFormValues({ purchaseId: "p1", printOrigin: "https://o/" });

		expect(out).toEqual({
			photo: "https://o/img/p.png",
			createdAt: "2024-01-01T00:00:00.000Z",
		});
	});

	it("propage l'erreur quand l'achat n'est pas payé", async () => {
		await expect(
			buildGuestPrintCvFormValues({ purchaseId: "absent", printOrigin: "https://o" }),
		).rejects.toMatchObject({ message: expect.stringContaining("Achat invité") });
	});
});
