import type { TemplateCv } from "@utils/trpc.types";
import { guestPdfService } from "@/services/billing/guestPdfService";
import { cvService } from "@/services/cv/cvService";
import { ForbiddenError, NotFoundError } from "@/services/errors";
import type { CvFormValues } from "@/services/schemas/cvSave.schema";
import { prisma } from "../../../../lib/prisma";
import { mapCvToSaveInput } from "../mapCvToSaveInput";
import { applyTemplateToForm } from "../utils/applyTemplateToForm";

/** Préfixe les chemins relatifs (photo, assets) pour Browserless. */
export function absolutizeAssetUrls<T>(value: T, origin: string): T {
	const base = origin.replace(/\/$/, "");
	return JSON.parse(
		JSON.stringify(value, (_key, v) => {
			if (typeof v !== "string") return v;
			if (v.startsWith("data:") || v.startsWith("http://") || v.startsWith("https://")) {
				return v;
			}
			if (v.startsWith("/")) return `${base}${v}`;
			return v;
		}),
	) as T;
}

/**
 * Charge un CV owned + map form print (Dates → ISO via JSON pour GSSP).
 */
export async function buildPrintCvFormValues(input: {
	cvId: string;
	userId: string;
	printOrigin: string;
}): Promise<CvFormValues> {
	const cv = await cvService.findById(input.cvId);
	if (!cv) {
		throw new NotFoundError("CV", input.cvId);
	}
	if (cv.userId !== input.userId) {
		throw new ForbiddenError("CV_FORBIDDEN", "CV non autorisé pour ce token.");
	}

	let form = mapCvToSaveInput(
		cv as Parameters<typeof mapCvToSaveInput>[0],
	) as unknown as CvFormValues;

	const layoutEmpty =
		form.layoutGeneral == null || Object.keys(form.layoutGeneral as object).length === 0;
	if (layoutEmpty && form.templateId) {
		const template = await prisma.cVTemplate.findUnique({
			where: { id: form.templateId },
		});
		if (template) {
			form = applyTemplateToForm(
				form,
				template as unknown as TemplateCv,
			) as unknown as CvFormValues;
		}
	}

	// GSSP = JSON only (pas SuperJSON) : Dates → strings
	const serializable = JSON.parse(JSON.stringify(form)) as CvFormValues;
	return absolutizeAssetUrls(serializable, input.printOrigin);
}

export function resolvePrintOrigin(req: {
	headers: { host?: string | string[] | undefined; [key: string]: string | string[] | undefined };
}): string {
	const fromEnv = process.env.PDF_PRINT_BASE_URL?.trim() || process.env.NEXTAUTH_URL?.trim() || "";
	if (fromEnv) return fromEnv.replace(/\/$/, "");

	const protoHeader = req.headers["x-forwarded-proto"];
	const proto = Array.isArray(protoHeader) ? protoHeader[0] : protoHeader;
	const hostRaw = req.headers.host;
	const host = (Array.isArray(hostRaw) ? hostRaw[0] : hostRaw)?.trim();
	if (host) {
		return `${proto === "https" ? "https" : "http"}://${host}`;
	}
	return "http://localhost:3001";
}

/** Rendu print d'un achat invité : snapshot figé, lisible seulement une fois la commande payée. */
export async function buildGuestPrintCvFormValues(input: {
	purchaseId: string;
	printOrigin: string;
}): Promise<CvFormValues> {
	const snapshot = await guestPdfService.getPrintSnapshot(input.purchaseId);
	const serializable = JSON.parse(JSON.stringify(snapshot)) as CvFormValues;
	return absolutizeAssetUrls(serializable, input.printOrigin);
}
