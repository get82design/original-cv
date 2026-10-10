import type { PdfGenerateInput, PdfProvider } from "./pdfProvider";

/**
 * PDF minimal valide (texte sélectionnable) — aucun Chrome.
 * Utilisé en local / tests tant que Browserless n’est pas branché.
 */
export class FakePdfProvider implements PdfProvider {
	async generate(input: PdfGenerateInput): Promise<Buffer> {
		const label = sanitizePdfText(input.title?.trim() || "Original CV");
		return buildMinimalPdf(label);
	}
}

function sanitizePdfText(text: string): string {
	// Helvetica Type1 : ASCII simple uniquement
	const cleaned = text.replace(/[^\x20-\x7E]/g, "?").slice(0, 80);
	return cleaned.length > 0 ? cleaned : "Original CV";
}

/** Construit un PDF 1 page A4 avec une ligne de texte. */
function buildMinimalPdf(text: string): Buffer {
	const streamContent = `BT /F1 24 Tf 72 720 Td (${escapePdfString(text)}) Tj ET`;
	const objects: string[] = [
		"1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n",
		"2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n",
		"3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>endobj\n",
		`4 0 obj<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>stream\n${streamContent}\nendstream\nendobj\n`,
		"5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj\n",
	];

	let body = "%PDF-1.4\n";
	const offsets: number[] = [0];
	for (const obj of objects) {
		offsets.push(Buffer.byteLength(body, "utf8"));
		body += obj;
	}

	const xrefStart = Buffer.byteLength(body, "utf8");
	let xref = `xref\n0 ${objects.length + 1}\n`;
	xref += "0000000000 65535 f \n";
	for (let i = 1; i <= objects.length; i++) {
		xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
	}
	body += xref;
	body += `trailer<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
	body += `startxref\n${xrefStart}\n%%EOF\n`;

	return Buffer.from(body, "utf8");
}

function escapePdfString(text: string): string {
	return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

export const fakePdfProvider = new FakePdfProvider();
