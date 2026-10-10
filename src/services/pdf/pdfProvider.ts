/** Entrée commune à tous les providers PDF (Fake / Browserless). */
export type PdfGenerateInput = {
	/** URL absolue de la page print (utilisée par Browserless). */
	renderUrl: string;
	timeoutMs: number;
	/** Métadonnées utiles au Fake (titre, etc.). */
	title?: string;
};

export interface PdfProvider {
	generate(input: PdfGenerateInput): Promise<Buffer>;
}

/** Timeout par défaut pour une génération PDF. */
export const PDF_DEFAULT_TIMEOUT_MS = 45_000;
