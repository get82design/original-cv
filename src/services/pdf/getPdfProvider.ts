import { BrowserlessPdfProvider } from "./browserlessPdfProvider";
import { fakePdfProvider } from "./fakePdfProvider";
import type { PdfProvider } from "./pdfProvider";

let singleton: PdfProvider | null = null;

/**
 * Factory PDF :
 * - `PDF_PROVIDER=browserless` + `BROWSERLESS_TOKEN` (+ URL) → Browserless
 * - sinon Fake (local / tests / clé absente)
 */
export function getPdfProvider(): PdfProvider {
	if (!singleton) {
		singleton = createPdfProviderFromEnv();
	}
	return singleton;
}

export function createPdfProviderFromEnv(env: NodeJS.ProcessEnv = process.env): PdfProvider {
	const mode = env.PDF_PROVIDER?.trim().toLowerCase();
	const token = env.BROWSERLESS_TOKEN?.trim();
	const baseUrl = env.BROWSERLESS_URL?.trim() || "https://production-sfo.browserless.io";

	if (mode === "browserless" && token) {
		return new BrowserlessPdfProvider(token, baseUrl);
	}
	return fakePdfProvider;
}

/** Tests : réinitialise le singleton. */
export function resetPdfProviderForTests(): void {
	singleton = null;
}
