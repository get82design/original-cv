import { createHmac, timingSafeEqual } from "node:crypto";
import type { CvSignatureVariantId } from "@/features/cv-editor/utils/cvSignatureVariants";
import { ValidationError } from "@/services/errors";

export const PDF_PRINT_TOKEN_TTL_MS = 10 * 60 * 1000;

export type PdfPrintTokenPayload = {
	cvId: string;
	userId: string;
	/** 1 = avec logo, 0 = sans */
	logo: 0 | 1;
	signature: CvSignatureVariantId;
	/** true : `cvId` est l'id d'un achat invité (snapshot), pas d'un CV en base */
	guest?: boolean;
	exp: number;
};

function getSecret(): string {
	const secret = process.env.NEXTAUTH_SECRET?.trim();
	if (!secret) {
		throw new ValidationError("NEXTAUTH_SECRET manquant pour signer les tokens PDF.");
	}
	return `pdf-print:${secret}`;
}

function b64url(input: string | Buffer): string {
	return Buffer.from(input)
		.toString("base64")
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");
}

function fromB64url(input: string): Buffer {
	const padded = input.replace(/-/g, "+").replace(/_/g, "/");
	const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
	return Buffer.from(padded + pad, "base64");
}

function sign(body: string): string {
	return b64url(createHmac("sha256", getSecret()).update(body).digest());
}

export function createPdfPrintToken(
	payload: Omit<PdfPrintTokenPayload, "exp"> & { exp?: number },
	now = Date.now(),
): string {
	const full: PdfPrintTokenPayload = {
		cvId: payload.cvId,
		userId: payload.userId,
		logo: payload.logo,
		signature: payload.signature,
		...(payload.guest ? { guest: true } : {}),
		exp: payload.exp ?? now + PDF_PRINT_TOKEN_TTL_MS,
	};
	const body = b64url(JSON.stringify(full));
	return `${body}.${sign(body)}`;
}

export function verifyPdfPrintToken(token: string, now = Date.now()): PdfPrintTokenPayload {
	const parts = token.split(".");
	if (parts.length !== 2 || !parts[0] || !parts[1]) {
		throw new ValidationError("Token PDF invalide.");
	}
	const [body, sig] = parts;
	const expected = sign(body);
	const a = Buffer.from(sig);
	const b = Buffer.from(expected);
	if (a.length !== b.length || !timingSafeEqual(a, b)) {
		throw new ValidationError("Token PDF invalide.");
	}

	let payload: PdfPrintTokenPayload;
	try {
		payload = JSON.parse(fromB64url(body).toString("utf8")) as PdfPrintTokenPayload;
	} catch {
		throw new ValidationError("Token PDF invalide.");
	}

	if (
		typeof payload.cvId !== "string" ||
		typeof payload.userId !== "string" ||
		(payload.logo !== 0 && payload.logo !== 1) ||
		typeof payload.exp !== "number" ||
		(payload.guest !== undefined && typeof payload.guest !== "boolean")
	) {
		throw new ValidationError("Token PDF invalide.");
	}

	if (payload.exp < now) {
		throw new ValidationError("Token PDF expiré.");
	}

	return payload;
}

export function buildPdfPrintUrl(input: { baseUrl: string; cvId: string; token: string }): string {
	const base = input.baseUrl.replace(/\/$/, "");
	return `${base}/render/cv/${encodeURIComponent(input.cvId)}?token=${encodeURIComponent(input.token)}`;
}

export function resolvePdfPrintBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
	const fromEnv = env.PDF_PRINT_BASE_URL?.trim() || env.NEXTAUTH_URL?.trim();
	if (!fromEnv) {
		throw new ValidationError(
			"PDF_PRINT_BASE_URL ou NEXTAUTH_URL requis pour construire l’URL d’impression.",
		);
	}
	return fromEnv.replace(/\/$/, "");
}
