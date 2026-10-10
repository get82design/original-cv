import "dotenv/config";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../lib/prisma";
import { BrowserlessPdfProvider } from "../src/services/pdf/browserlessPdfProvider";
import {
	buildPdfPrintUrl,
	createPdfPrintToken,
	resolvePdfPrintBaseUrl,
} from "../src/services/pdf/pdfPrintToken";
import { PDF_DEFAULT_TIMEOUT_MS } from "../src/services/pdf/pdfProvider";

async function main() {
	const token = process.env.BROWSERLESS_TOKEN?.trim();
	const baseUrl =
		process.env.BROWSERLESS_URL?.trim() || "https://production-sfo.browserless.io";
	if (!token) {
		throw new Error("BROWSERLESS_TOKEN manquant");
	}

	const printBase = resolvePdfPrintBaseUrl();
	console.log("PDF_PRINT_BASE_URL =", printBase);

	const cv = await prisma.cV.findFirst({
		orderBy: { updatedAt: "desc" },
		select: {
			id: true,
			title: true,
			userId: true,
			headerCv: { select: { prenom: true, nom: true, title: true } },
		},
	});
	if (!cv) {
		throw new Error("Aucun CV en base — crée/sauvegarde un CV dans l’éditeur d’abord.");
	}
	console.log("CV =", {
		id: cv.id,
		title: cv.title,
		name: [cv.headerCv?.prenom, cv.headerCv?.nom].filter(Boolean).join(" "),
	});

	const printToken = createPdfPrintToken({
		cvId: cv.id,
		userId: cv.userId,
		logo: 1,
		signature: "minimal",
	});
	const renderUrl = buildPdfPrintUrl({
		baseUrl: printBase,
		cvId: cv.id,
		token: printToken,
	});
	console.log("renderUrl =", renderUrl.replace(printToken, "[token]"));

	// Sanity : la page print répond via le tunnel
	const pageRes = await fetch(renderUrl);
	console.log("print page status =", pageRes.status);
	if (!pageRes.ok) {
		throw new Error(`Page print inaccessible (${pageRes.status})`);
	}
	const html = await pageRes.text();
	if (!html.includes("data-pdf-ready")) {
		throw new Error("Page print sans data-pdf-ready");
	}
	// SSR / hydration : le shell print doit monter le pipeline éditeur
	if (!html.includes("cv-print-root") && !html.includes("__NEXT_DATA__")) {
		throw new Error("Page print sans payload Next");
	}
	const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
	if (nextDataMatch?.[1] && !nextDataMatch[1].includes("formValues")) {
		throw new Error("GSSP sans formValues — stub encore actif ?");
	}

	const provider = new BrowserlessPdfProvider(token, baseUrl);
	console.log("Appel Browserless /pdf…");
	const buffer = await provider.generate({
		renderUrl,
		timeoutMs: PDF_DEFAULT_TIMEOUT_MS,
		title: cv.title,
	});
	console.log("PDF bytes =", buffer.length, "header =", buffer.subarray(0, 4).toString("utf8"));

	if (buffer.subarray(0, 4).toString("utf8") !== "%PDF") {
		throw new Error("Réponse non-PDF");
	}

	// Stub minimal ~45–55 Ko ; layout éditeur multi-sections nettement plus gros.
	if (buffer.length < 60_000) {
		throw new Error(
			`PDF trop léger (${buffer.length}) — rendu print probablement encore trop minimal`,
		);
	}

	const out = path.join(process.cwd(), "tmp-smoke-browserless.pdf");
	await writeFile(out, buffer);
	console.log("OK — écrit", out);
}

main()
	.catch((err) => {
		console.error("FAIL", err);
		process.exitCode = 1;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
