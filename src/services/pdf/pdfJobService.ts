import type { CvSignatureVariantId } from "@/features/cv-editor/utils/cvSignatureVariants";
import { templateAccessService } from "@/services/commons/templateAccessService";
import { ConflictError, NotFoundError, ValidationError } from "@/services/errors";
import { getPreviewStorage } from "@/services/storage/previewStorage";
import { assertCvDailyDownloadLimit } from "@/services/user/downloadGuards";
import { userService } from "@/services/user/userService";
import type { DownloadVariant, PdfJob, PdfJobStatus } from "../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import { getPdfProvider } from "./getPdfProvider";
import { buildPdfPrintUrl, createPdfPrintToken, resolvePdfPrintBaseUrl } from "./pdfPrintToken";
import { PDF_DEFAULT_TIMEOUT_MS, type PdfProvider } from "./pdfProvider";
import {
	PDF_FAILED_MESSAGE,
	PDF_FAILED_NOT_DEBITED_MESSAGE,
	recordPdfFailure,
} from "./recordPdfFailure";

const ACTIVE_STATUSES: PdfJobStatus[] = ["PENDING", "RUNNING"];

export type PdfJobStartInput = {
	cvId: string;
	/** WITH_LOGO = gratuit, WITHOUT_LOGO = payant */
	variant: DownloadVariant;
	signatureVariant?: CvSignatureVariantId;
	primaryColorName?: string;
};

export type PdfJobStatusResult = {
	jobId: string;
	status: PdfJobStatus;
	pdfUrl: string | null;
	errorMessage: string | null;
	variant: DownloadVariant;
};

export class PdfJobService {
	constructor(private readonly providerFactory: () => PdfProvider = getPdfProvider) {}

	/**
	 * Crée un job PENDING après asserts (solde, premium, plafond 3/24h, lock actif).
	 * Lance le traitement en fire-and-forget.
	 */
	async start(userId: string, input: PdfJobStartInput): Promise<{ jobId: string }> {
		const cvId = input.cvId.trim();
		if (!cvId || cvId === "0") {
			throw new ValidationError("Enregistrez le CV avant de télécharger.");
		}

		const cv = await prisma.cV.findFirst({
			where: { id: cvId, userId },
			select: {
				id: true,
				title: true,
				templateId: true,
				primaryColorName: true,
				layoutGeneral: true,
			},
		});
		if (!cv) {
			throw new NotFoundError("CV", cvId);
		}

		await templateAccessService.assertCanDownloadTemplate(userId, cv.templateId);
		await templateAccessService.assertLayoutAllowed(cv.templateId, cv.layoutGeneral);
		await assertCvDailyDownloadLimit(userId, cvId);

		const user = await prisma.user.findUnique({
			where: { id: userId },
			select: { freeDownloadsRemaining: true, downloadCredits: true },
		});
		if (!user) {
			throw new NotFoundError("USER", userId);
		}

		if (input.variant === "WITH_LOGO") {
			if (user.freeDownloadsRemaining <= 0) {
				throw new ValidationError("Aucun téléchargement gratuit disponible.");
			}
		} else if (user.downloadCredits <= 0) {
			throw new ValidationError("Aucun crédit de téléchargement disponible.");
		}

		const active = await prisma.pdfJob.findFirst({
			where: {
				userId,
				cvId,
				status: { in: ACTIVE_STATUSES },
			},
			select: { id: true },
		});
		if (active) {
			throw new ConflictError("PDF_JOB_ACTIVE", "Une génération PDF est déjà en cours pour ce CV.");
		}

		const signatureVariant =
			input.variant === "WITH_LOGO" ? (input.signatureVariant ?? "minimal") : null;
		const primaryColorName = input.primaryColorName?.trim() || cv.primaryColorName || null;

		const job = await prisma.pdfJob.create({
			data: {
				userId,
				cvId,
				variant: input.variant,
				signatureVariant,
				primaryColorName,
				status: "PENDING",
			},
		});

		// En Vitest on laisse les tests appeler processJob explicitement (évite la course).
		const isTest = process.env.VITEST === "true" || process.env.NODE_ENV === "test";
		if (!isTest) {
			void this.processJob(job.id).catch((err) => {
				console.error("[pdfJobService.processJob]", job.id, err);
			});
		}

		return { jobId: job.id };
	}

	/**
	 * Statut d’un job owned. Si encore PENDING, relance le claim (reprise après crash).
	 */
	async getStatus(userId: string, jobId: string): Promise<PdfJobStatusResult> {
		const job = await this.requireOwnedJob(userId, jobId);

		if (job.status === "PENDING") {
			void this.processJob(job.id).catch((err) => {
				console.error("[pdfJobService.processJob.requeue]", job.id, err);
			});
		}

		return this.toStatusResult(job);
	}

	/**
	 * Claim atomique PENDING→RUNNING puis génère, stocke, débite, marque READY/FAILED.
	 */
	async processJob(jobId: string): Promise<void> {
		const claimed = await prisma.pdfJob.updateMany({
			where: { id: jobId, status: "PENDING" },
			data: { status: "RUNNING", startedAt: new Date() },
		});
		if (claimed.count === 0) {
			return;
		}

		const job = await prisma.pdfJob.findUnique({ where: { id: jobId } });
		if (!job) return;

		let debited = false;
		try {
			const cv = await prisma.cV.findUnique({
				where: { id: job.cvId },
				select: { id: true, title: true, pdfVersion: true, templateId: true, pdfUrl: true },
			});
			if (!cv) {
				throw new NotFoundError("CV", job.cvId);
			}

			const logo: 0 | 1 = job.variant === "WITH_LOGO" ? 1 : 0;
			const signature = (job.signatureVariant as CvSignatureVariantId | null) ?? "minimal";
			const token = createPdfPrintToken({
				cvId: job.cvId,
				userId: job.userId,
				logo,
				signature,
			});
			const renderUrl = buildPdfPrintUrl({
				baseUrl: resolvePdfPrintBaseUrl(),
				cvId: job.cvId,
				token,
			});

			const provider = this.providerFactory();
			const buffer = await provider.generate({
				renderUrl,
				timeoutMs: PDF_DEFAULT_TIMEOUT_MS,
				title: cv.title,
			});

			const nextVersion = cv.pdfVersion + 1;
			const storage = getPreviewStorage();
			const { publicUrl } = await storage.put({
				key: `${job.userId}/${job.cvId}-v${nextVersion}.pdf`,
				body: buffer,
				contentType: "application/pdf",
			});

			const meta = {
				cvId: job.cvId,
				templateId: cv.templateId,
				...(job.primaryColorName ? { primaryColorName: job.primaryColorName } : {}),
			};

			if (job.variant === "WITH_LOGO") {
				await userService.consumeFreeDownload(job.userId, meta);
			} else {
				await userService.consumePaidDownload(job.userId, meta);
			}
			debited = true;

			await prisma.$transaction([
				prisma.pdfJob.update({
					where: { id: job.id },
					data: {
						status: "READY",
						pdfUrl: publicUrl,
						finishedAt: new Date(),
						errorMessage: null,
					},
				}),
				prisma.cV.update({
					where: { id: job.cvId },
					data: {
						pdfUrl: publicUrl,
						pdfVersion: nextVersion,
						pdfGeneratedAt: new Date(),
					},
				}),
			]);

			// Minimisation (RGPD) : la version précédente n'est plus référencée, on ne la garde pas.
			await storage.deleteIfManaged(cv.pdfUrl);
		} catch (err) {
			await recordPdfFailure({
				path: "pdf.generate",
				context: `Job ${jobId}${debited ? " (crédit déjà débité)" : ""}`,
				error: err,
				userId: job.userId,
			});
			await prisma.pdfJob.update({
				where: { id: jobId },
				data: {
					status: "FAILED",
					errorMessage: debited ? PDF_FAILED_MESSAGE : PDF_FAILED_NOT_DEBITED_MESSAGE,
					finishedAt: new Date(),
				},
			});
		}
	}

	private async requireOwnedJob(userId: string, jobId: string): Promise<PdfJob> {
		const job = await prisma.pdfJob.findFirst({
			where: { id: jobId, userId },
		});
		if (!job) {
			throw new NotFoundError("PDF_JOB", jobId);
		}
		return job;
	}

	private toStatusResult(job: PdfJob): PdfJobStatusResult {
		return {
			jobId: job.id,
			status: job.status,
			pdfUrl: job.pdfUrl,
			errorMessage: job.errorMessage,
			variant: job.variant,
		};
	}
}

export const pdfJobService = new PdfJobService();
