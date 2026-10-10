import type { CvSignatureVariantId } from "@/features/cv-editor/utils/cvSignatureVariants";
import type { DownloadVariant } from "../../../../generated/prisma/client";

export type PdfJobPollStatus = {
	jobId: string;
	status: "PENDING" | "RUNNING" | "READY" | "FAILED";
	pdfUrl: string | null;
	errorMessage: string | null;
	variant: DownloadVariant;
};

const POLL_INTERVAL_MS = 1_200;
const POLL_MAX_MS = 90_000;

/**
 * Poll jusqu’à READY/FAILED puis déclenche le téléchargement navigateur.
 */
export async function waitForPdfJobAndDownload(options: {
	jobId: string;
	fileBaseName: string;
	getStatus: (jobId: string) => Promise<PdfJobPollStatus>;
}): Promise<PdfJobPollStatus> {
	const started = Date.now();
	let last: PdfJobPollStatus | null = null;

	while (Date.now() - started < POLL_MAX_MS) {
		last = await options.getStatus(options.jobId);
		if (last.status === "READY") {
			if (!last.pdfUrl) {
				throw new Error("PDF prêt mais URL manquante.");
			}
			await triggerBrowserDownload(last.pdfUrl, `${sanitizeFileName(options.fileBaseName)}.pdf`);
			return last;
		}
		if (last.status === "FAILED") {
			throw new Error(last.errorMessage || "Échec de génération du PDF.");
		}
		await sleep(POLL_INTERVAL_MS);
	}

	throw new Error("Délai dépassé lors de la génération du PDF.");
}

function isCrossOriginUrl(url: string): boolean {
	if (typeof window === "undefined") return false;
	try {
		return new URL(url, window.location.href).origin !== window.location.origin;
	} catch {
		return false;
	}
}

/**
 * R2 / URL absolue externe : pas de CORS → lien direct (pas de fetch blob).
 * Same-origin (`/uploads/…`) : fetch blob pour imposer le nom de fichier.
 */
export async function triggerBrowserDownload(url: string, fileName: string): Promise<void> {
	if (isCrossOriginUrl(url)) {
		const a = document.createElement("a");
		a.href = url;
		a.download = fileName;
		a.target = "_blank";
		a.rel = "noopener";
		document.body.appendChild(a);
		a.click();
		a.remove();
		return;
	}

	const res = await fetch(url);
	if (!res.ok) {
		throw new Error("Impossible de télécharger le fichier PDF.");
	}
	const blob = await res.blob();
	const objectUrl = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = objectUrl;
	a.download = fileName;
	a.rel = "noopener";
	document.body.appendChild(a);
	a.click();
	a.remove();
	URL.revokeObjectURL(objectUrl);
}

export function downloadVariantFromMode(mode: "free" | "paid"): DownloadVariant {
	return mode === "free" ? "WITH_LOGO" : "WITHOUT_LOGO";
}

export function sanitizeFileName(name: string): string {
	const cleaned = [...name.trim()]
		.filter((ch) => {
			const code = ch.charCodeAt(0);
			if (code < 32) return false;
			return !'<>:"/\\|?*'.includes(ch);
		})
		.join("")
		.replace(/\s+/g, "-")
		.slice(0, 80);
	return cleaned || "cv";
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

export type PdfStartPayload = {
	cvId: string;
	variant: DownloadVariant;
	signatureVariant?: CvSignatureVariantId;
	primaryColorName?: string;
};
