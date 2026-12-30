import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError, ValidationError } from "@/services/errors";
import { FakePdfProvider } from "@/services/pdf/fakePdfProvider";
import { PdfJobService } from "@/services/pdf/pdfJobService";
import type { PdfProvider } from "@/services/pdf/pdfProvider";
import { PDF_FAILED_NOT_DEBITED_MESSAGE } from "@/services/pdf/recordPdfFailure";
import { prismaTest } from "../../../lib/prismaTest";
import { createTestCV } from "../../utils/create-test-cv";

const failingProvider: PdfProvider = {
	async generate() {
		throw new ValidationError("Échec provider test.");
	},
};

describe("PdfJobService", () => {
	beforeEach(() => {
		process.env.NEXTAUTH_SECRET ??= "test-secret-pdf-job";
		process.env.NEXTAUTH_URL ??= "http://localhost:3001";
		process.env.PDF_PROVIDER = "fake";
	});

	async function seedCredits(userId: string, opts: { free?: number; paid?: number } = {}) {
		await prismaTest.user.update({
			where: { id: userId },
			data: {
				freeDownloadsRemaining: opts.free ?? 2,
				downloadCredits: opts.paid ?? 2,
			},
		});
	}

	it("refuse sans crédit gratuit", async () => {
		const { user, cv } = await createTestCV();
		await seedCredits(user.id, { free: 0, paid: 5 });
		const service = new PdfJobService(() => new FakePdfProvider());

		await expect(service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" })).rejects.toThrow(
			ValidationError,
		);
	});

	it("refuse sans crédit payant", async () => {
		const { user, cv } = await createTestCV();
		await seedCredits(user.id, { free: 5, paid: 0 });
		const service = new PdfJobService(() => new FakePdfProvider());

		await expect(service.start(user.id, { cvId: cv.id, variant: "WITHOUT_LOGO" })).rejects.toThrow(
			ValidationError,
		);
	});

	it("refuse le plafond 3 DL / 24 h", async () => {
		const { user, cv } = await createTestCV();
		await seedCredits(user.id, { free: 5 });
		const now = new Date();
		for (let i = 0; i < 3; i++) {
			await prismaTest.downloadEvent.create({
				data: {
					variant: "WITH_LOGO",
					userId: user.id,
					cvId: cv.id,
					createdAt: new Date(now.getTime() - 60_000),
				},
			});
		}
		const service = new PdfJobService(() => new FakePdfProvider());

		await expect(service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" })).rejects.toThrow(
			ValidationError,
		);
	});

	it("un seul job actif par CV", async () => {
		const { user, cv } = await createTestCV();
		await seedCredits(user.id, { free: 5 });
		await prismaTest.pdfJob.create({
			data: {
				userId: user.id,
				cvId: cv.id,
				variant: "WITH_LOGO",
				status: "RUNNING",
			},
		});
		const service = new PdfJobService(() => new FakePdfProvider());

		await expect(service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" })).rejects.toThrow(
			ConflictError,
		);
	});

	it("succès Fake → débit 1 + DownloadEvent + pdfUrl", async () => {
		const { user, cv } = await createTestCV();
		await seedCredits(user.id, { free: 3, paid: 0 });
		const service = new PdfJobService(() => new FakePdfProvider());

		const { jobId } = await service.start(user.id, {
			cvId: cv.id,
			variant: "WITH_LOGO",
			signatureVariant: "band",
		});
		await service.processJob(jobId);

		const job = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } });
		expect(job.status).toBe("READY");
		expect(job.pdfUrl).toBeTruthy();
		expect(job.pdfUrl).toMatch(/\.pdf/i);

		const updatedUser = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(updatedUser.freeDownloadsRemaining).toBe(2);

		const events = await prismaTest.downloadEvent.findMany({
			where: { userId: user.id, cvId: cv.id },
		});
		expect(events).toHaveLength(1);
		expect(events[0]?.variant).toBe("WITH_LOGO");

		const updatedCv = await prismaTest.cV.findUniqueOrThrow({ where: { id: cv.id } });
		expect(updatedCv.pdfUrl).toBe(job.pdfUrl);
		expect(updatedCv.pdfVersion).toBe(1);
		expect(updatedCv.pdfGeneratedAt).toBeTruthy();
	});

	it("échec provider → FAILED sans débit", async () => {
		const { user, cv } = await createTestCV();
		await seedCredits(user.id, { free: 3 });
		const service = new PdfJobService(() => failingProvider);

		const { jobId } = await service.start(user.id, {
			cvId: cv.id,
			variant: "WITH_LOGO",
		});
		await service.processJob(jobId);

		const job = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } });
		expect(job.status).toBe("FAILED");
		expect(job.errorMessage).toBe(PDF_FAILED_NOT_DEBITED_MESSAGE);
		const logged = await prismaTest.apiErrorEvent.findFirstOrThrow();
		expect(logged.path).toBe("pdf.generate");
		expect(logged.userId).toBe(user.id);
		expect(logged.message).toMatch(new RegExp(`^Job ${jobId} : .*Échec provider`, "i"));

		const updatedUser = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(updatedUser.freeDownloadsRemaining).toBe(3);

		const events = await prismaTest.downloadEvent.count({
			where: { userId: user.id, cvId: cv.id },
		});
		expect(events).toBe(0);
	});

	it("claim idempotent : second processJob no-op si déjà RUNNING/READY", async () => {
		const { user, cv } = await createTestCV();
		await seedCredits(user.id, { paid: 3 });
		const service = new PdfJobService(() => new FakePdfProvider());

		const { jobId } = await service.start(user.id, {
			cvId: cv.id,
			variant: "WITHOUT_LOGO",
		});
		await service.processJob(jobId);
		const first = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } });
		expect(first.status).toBe("READY");

		await service.processJob(jobId);
		const second = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } });
		expect(second.status).toBe("READY");
		expect(second.pdfUrl).toBe(first.pdfUrl);

		const updatedUser = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(updatedUser.downloadCredits).toBe(2);
	});
});
