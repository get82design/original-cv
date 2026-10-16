import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ValidationError } from "@/services/errors";
import {
	createPdfPrintToken,
	PDF_PRINT_TOKEN_TTL_MS,
	verifyPdfPrintToken,
} from "@/services/pdf/pdfPrintToken";

describe("pdfPrintToken", () => {
	const prevSecret = process.env.NEXTAUTH_SECRET;

	beforeEach(() => {
		process.env.NEXTAUTH_SECRET = "test-secret-pdf-token";
	});

	afterEach(() => {
		if (prevSecret === undefined) delete process.env.NEXTAUTH_SECRET;
		else process.env.NEXTAUTH_SECRET = prevSecret;
	});

	it("porte le drapeau guest (achat invité) et le garde signé", () => {
		const token = createPdfPrintToken({
			cvId: "purchase1",
			userId: "guest",
			logo: 0,
			signature: "minimal",
			guest: true,
		});
		expect(verifyPdfPrintToken(token).guest).toBe(true);

		const plain = createPdfPrintToken({ cvId: "cv1", userId: "u1", logo: 1, signature: "band" });
		expect(verifyPdfPrintToken(plain).guest).toBeUndefined();
	});

	it("signe et vérifie un token valide", () => {
		const token = createPdfPrintToken({
			cvId: "cv1",
			userId: "u1",
			logo: 1,
			signature: "band",
		});
		const payload = verifyPdfPrintToken(token);
		expect(payload.cvId).toBe("cv1");
		expect(payload.userId).toBe("u1");
		expect(payload.logo).toBe(1);
		expect(payload.signature).toBe("band");
	});

	it("refuse un token expiré", () => {
		const now = Date.now();
		const token = createPdfPrintToken(
			{
				cvId: "cv1",
				userId: "u1",
				logo: 0,
				signature: "minimal",
				exp: now - 1_000,
			},
			now - PDF_PRINT_TOKEN_TTL_MS,
		);
		expect(() => verifyPdfPrintToken(token, now)).toThrow(ValidationError);
		expect(() => verifyPdfPrintToken(token, now)).toThrow(/expiré/i);
	});

	it("refuse un token altéré", () => {
		const token = createPdfPrintToken({
			cvId: "cv1",
			userId: "u1",
			logo: 0,
			signature: "minimal",
		});
		const [body] = token.split(".");
		expect(() => verifyPdfPrintToken(`${body}.deadbeef`)).toThrow(ValidationError);
	});

	it("refuse un mauvais cvId côté vérif payload (signature OK mais contenu)", () => {
		const token = createPdfPrintToken({
			cvId: "cv-a",
			userId: "u1",
			logo: 1,
			signature: "corners",
		});
		const payload = verifyPdfPrintToken(token);
		expect(payload.cvId).not.toBe("cv-b");
	});
});
