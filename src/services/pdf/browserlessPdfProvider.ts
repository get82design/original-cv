import { ValidationError } from "@/services/errors";
import type { PdfGenerateInput, PdfProvider } from "./pdfProvider";

/**
 * Client Browserless (REST /pdf) — activé seulement si token + URL configurés.
 * Sans config, la factory renvoie FakePdfProvider.
 */
export class BrowserlessPdfProvider implements PdfProvider {
	constructor(
		private readonly token: string,
		private readonly baseUrl: string,
	) {}

	async generate(input: PdfGenerateInput): Promise<Buffer> {
		const origin = this.baseUrl.replace(/\/$/, "");
		const url = `${origin}/pdf?token=${encodeURIComponent(this.token)}`;
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), input.timeoutMs);

		try {
			const res = await fetch(url, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					url: input.renderUrl,
					// Même cadre que l’éditeur (940×1300) — évite le bandeau vide du ratio A4.
					options: {
						width: "940px",
						height: "1300px",
						printBackground: true,
						margin: { top: 0, right: 0, bottom: 0, left: 0 },
					},
					gotoOptions: {
						waitUntil: "networkidle2",
						timeout: input.timeoutMs,
					},
					waitForSelector: {
						selector: '[data-pdf-ready="true"]',
						timeout: input.timeoutMs,
					},
				}),
				signal: controller.signal,
			});

			if (!res.ok) {
				const detail = await res.text().catch(() => "");
				throw new ValidationError(
					`Échec de génération PDF (Browserless ${res.status})${detail ? ` : ${detail.slice(0, 200)}` : ""}`,
				);
			}

			const arrayBuffer = await res.arrayBuffer();
			const buffer = Buffer.from(arrayBuffer);
			if (buffer.length < 5 || buffer.subarray(0, 4).toString("utf8") !== "%PDF") {
				throw new ValidationError("Réponse Browserless invalide (pas un PDF).");
			}
			return buffer;
		} catch (err) {
			if (err instanceof ValidationError) throw err;
			if (err instanceof Error && err.name === "AbortError") {
				throw new ValidationError("Délai dépassé lors de la génération du PDF.");
			}
			throw new ValidationError(
				err instanceof Error
					? `Erreur Browserless : ${err.message}`
					: "Erreur Browserless inconnue.",
			);
		} finally {
			clearTimeout(timer);
		}
	}
}
