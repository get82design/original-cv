import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError, ValidationError } from "@/services/errors";
import { FakePdfProvider } from "@/services/pdf/fakePdfProvider";
import { PdfJobService } from "@/services/pdf/pdfJobService";
import type { PdfProvider } from "@/services/pdf/pdfProvider";
import {
	PDF_FAILED_MESSAGE,
	PDF_FAILED_NOT_DEBITED_MESSAGE,
} from "@/services/pdf/recordPdfFailure";
import * as previewStorage from "@/services/storage/previewStorage";
import { prismaTest } from "../../../lib/prismaTest";
import { createTestCV } from "../../utils/create-test-cv";
import { createTestUser } from "../../utils/create-test-user";

async function seedCredits(userId: string, opts: { free?: number; paid?: number } = {}) {
	await prismaTest.user.update({
		where: { id: userId },
		data: { freeDownloadsRemaining: opts.free ?? 3, downloadCredits: opts.paid ?? 3 },
	});
}

const fake = () => new FakePdfProvider();

describe("PdfJobService — cas complémentaires", () => {
	beforeEach(() => {
		process.env.NEXTAUTH_SECRET ??= "test-secret-pdf-job";
		process.env.NEXTAUTH_URL ??= "http://localhost:3001";
		process.env.PDF_PROVIDER = "fake";
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("start", () => {
		it.each(["", "   ", "0", " 0 "])("refuse un cvId non enregistré (%j)", async (cvId) => {
			const user = await createTestUser();
			const service = new PdfJobService(fake);

			await expect(service.start(user.id, { cvId, variant: "WITH_LOGO" })).rejects.toThrow(
				"Enregistrez le CV avant de télécharger.",
			);
		});

		it("NOT_FOUND pour un CV inconnu", async () => {
			const user = await createTestUser();
			const service = new PdfJobService(fake);

			await expect(
				service.start(user.id, { cvId: "inconnu", variant: "WITH_LOGO" }),
			).rejects.toBeInstanceOf(NotFoundError);
		});

		it("NOT_FOUND pour le CV d'un autre utilisateur (pas de fuite d'existence)", async () => {
			const { cv } = await createTestCV();
			const other = await createTestUser();
			await seedCredits(other.id);
			const service = new PdfJobService(fake);

			await expect(
				service.start(other.id, { cvId: cv.id, variant: "WITH_LOGO" }),
			).rejects.toBeInstanceOf(NotFoundError);
			expect(await prismaTest.pdfJob.count({ where: { cvId: cv.id } })).toBe(0);
		});

		it("WITH_LOGO : signature « minimal » par défaut, sinon celle demandée", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);

			const a = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });
			const jobA = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: a.jobId } });
			expect(jobA.signatureVariant).toBe("minimal");
			await prismaTest.pdfJob.update({ where: { id: a.jobId }, data: { status: "READY" } });

			const b = await service.start(user.id, {
				cvId: cv.id,
				variant: "WITH_LOGO",
				signatureVariant: "corners",
			});
			const jobB = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: b.jobId } });
			expect(jobB.signatureVariant).toBe("corners");
		});

		it("WITHOUT_LOGO : aucune signature, même demandée", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);

			const { jobId } = await service.start(user.id, {
				cvId: cv.id,
				variant: "WITHOUT_LOGO",
				signatureVariant: "band",
			});

			const job = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } });
			expect(job.signatureVariant).toBeNull();
			expect(job.status).toBe("PENDING");
		});

		it("couleur : celle de la demande (trimée), sinon celle du CV, sinon null", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);
			const colorOf = async (jobId: string) =>
				(await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } })).primaryColorName;
			const finish = (jobId: string) =>
				prismaTest.pdfJob.update({ where: { id: jobId }, data: { status: "READY" } });

			const none = await service.start(user.id, { cvId: cv.id, variant: "WITHOUT_LOGO" });
			expect(await colorOf(none.jobId)).toBeNull();
			await finish(none.jobId);

			await prismaTest.cV.update({ where: { id: cv.id }, data: { primaryColorName: "Bleu" } });
			const fromCv = await service.start(user.id, { cvId: cv.id, variant: "WITHOUT_LOGO" });
			expect(await colorOf(fromCv.jobId)).toBe("Bleu");
			await finish(fromCv.jobId);

			const asked = await service.start(user.id, {
				cvId: cv.id,
				variant: "WITHOUT_LOGO",
				primaryColorName: "  Rouge  ",
			});
			expect(await colorOf(asked.jobId)).toBe("Rouge");
		});

		it("ne débite rien au démarrage", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id, { free: 2, paid: 2 });
			const service = new PdfJobService(fake);

			await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });

			const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
			expect(after.freeDownloadsRemaining).toBe(2);
			expect(after.downloadCredits).toBe(2);
		});

		it("autorise un nouveau job quand le précédent est terminé (FAILED)", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);
			const first = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });
			await prismaTest.pdfJob.update({ where: { id: first.jobId }, data: { status: "FAILED" } });

			const second = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });

			expect(second.jobId).not.toBe(first.jobId);
		});
	});

	describe("getStatus", () => {
		it("NOT_FOUND pour un job inconnu ou d'un autre utilisateur", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });
			const other = await createTestUser();

			await expect(service.getStatus(user.id, "inconnu")).rejects.toBeInstanceOf(NotFoundError);
			await expect(service.getStatus(other.id, jobId)).rejects.toBeInstanceOf(NotFoundError);
		});

		it("job PENDING : renvoie le statut et relance le traitement", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);
			const spy = vi.spyOn(service, "processJob").mockResolvedValue(undefined);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });

			const res = await service.getStatus(user.id, jobId);

			expect(res).toEqual({
				jobId,
				status: "PENDING",
				pdfUrl: null,
				errorMessage: null,
				variant: "WITH_LOGO",
			});
			expect(spy).toHaveBeenCalledWith(jobId);
		});

		it("job PENDING : une relance qui échoue n'empêche pas la réponse", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);
			vi.spyOn(service, "processJob").mockRejectedValue(new Error("crash"));
			const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });

			await expect(service.getStatus(user.id, jobId)).resolves.toMatchObject({ jobId });
			await vi.waitFor(() => expect(errSpy).toHaveBeenCalled());
		});

		it.each(["RUNNING", "READY", "FAILED"] as const)("job %s : pas de relance", async (status) => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);
			const spy = vi.spyOn(service, "processJob").mockResolvedValue(undefined);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });
			await prismaTest.pdfJob.update({
				where: { id: jobId },
				data: { status, pdfUrl: status === "READY" ? "/p.pdf" : null, errorMessage: "e" },
			});

			const res = await service.getStatus(user.id, jobId);

			expect(res.status).toBe(status);
			expect(res.errorMessage).toBe("e");
			expect(spy).not.toHaveBeenCalled();
		});
	});

	describe("processJob", () => {
		it("job inconnu : no-op sans erreur", async () => {
			await expect(new PdfJobService(fake).processJob("inconnu")).resolves.toBeUndefined();
		});

		it("WITHOUT_LOGO : débite un crédit payant, pas le gratuit", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id, { free: 3, paid: 3 });
			const service = new PdfJobService(fake);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITHOUT_LOGO" });

			await service.processJob(jobId);

			const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
			expect(after.downloadCredits).toBe(2);
			expect(after.freeDownloadsRemaining).toBe(3);
			const events = await prismaTest.downloadEvent.findMany({ where: { cvId: cv.id } });
			expect(events.map((e) => e.variant)).toEqual(["WITHOUT_LOGO"]);
		});

		it("transmet titre, URL de rendu signée et délai au provider", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const generate = vi.fn(async () => Buffer.from("%PDF-1.4"));
			const provider: PdfProvider = { generate };
			const service = new PdfJobService(() => provider);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });

			await service.processJob(jobId);

			const arg = (
				generate.mock.calls[0] as unknown as [Parameters<PdfProvider["generate"]>[0]]
			)[0];
			expect(arg.title).toBe("Test CV");
			expect(arg.timeoutMs).toBe(45_000);
			expect(arg.renderUrl).toContain(cv.id);
			expect(arg.renderUrl).toMatch(/[?&]t(oken)?=/);
		});

		it("incrémente pdfVersion à chaque génération et change l'URL", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id, { free: 5 });
			const service = new PdfJobService(fake);

			const a = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });
			await service.processJob(a.jobId);
			const afterA = await prismaTest.cV.findUniqueOrThrow({ where: { id: cv.id } });

			const b = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });
			await service.processJob(b.jobId);
			const afterB = await prismaTest.cV.findUniqueOrThrow({ where: { id: cv.id } });

			expect(afterA.pdfVersion).toBe(1);
			expect(afterB.pdfVersion).toBe(2);
			expect(afterB.pdfUrl).not.toBe(afterA.pdfUrl);
			expect(afterB.pdfUrl).toContain("-v2.pdf");
		});

		it("job READY : errorMessage remis à null et finishedAt renseigné", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });

			await service.processJob(jobId);

			const job = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } });
			expect(job.errorMessage).toBeNull();
			expect(job.startedAt).toBeTruthy();
			expect(job.finishedAt).toBeTruthy();
		});

		it("CV supprimé entre start et processJob : le job part en cascade, rien n'est débité", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });
			await prismaTest.cV.delete({ where: { id: cv.id } });

			await expect(service.processJob(jobId)).resolves.toBeUndefined();

			expect(await prismaTest.pdfJob.findUnique({ where: { id: jobId } })).toBeNull();
			const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
			expect(after.freeDownloadsRemaining).toBe(3);
			expect(await prismaTest.downloadEvent.count({ where: { userId: user.id } })).toBe(0);
		});

		it("panne après le débit : le message ne dit pas que rien n'a été débité", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const service = new PdfJobService(fake);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });
			vi.spyOn(previewStorage, "getPreviewStorage").mockReturnValue({
				put: async () => ({ publicUrl: "/x.pdf" }),
				deleteIfManaged: async () => {
					throw new Error("stockage KO");
				},
			} as unknown as ReturnType<typeof previewStorage.getPreviewStorage>);

			await service.processJob(jobId);

			const job = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } });
			expect(job.errorMessage).toBe(PDF_FAILED_MESSAGE);
			const logged = await prismaTest.apiErrorEvent.findFirstOrThrow();
			expect(logged.message).toBe(`Job ${jobId} (crédit déjà débité) : stockage KO`);
		});

		it("message technique long : jamais montré, gardé dans le journal", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const provider: PdfProvider = {
				async generate() {
					throw new Error("e".repeat(900));
				},
			};
			const service = new PdfJobService(() => provider);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });

			await service.processJob(jobId);

			const job = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } });
			expect(job.status).toBe("FAILED");
			expect(job.errorMessage).toBe(PDF_FAILED_NOT_DEBITED_MESSAGE);
			const logged = await prismaTest.apiErrorEvent.findFirstOrThrow();
			expect(logged.message).toContain("e".repeat(900));
		});

		it("rejet non-Error → message générique", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const provider: PdfProvider = {
				async generate() {
					throw "boom";
				},
			};
			const service = new PdfJobService(() => provider);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });

			await service.processJob(jobId);

			const job = await prismaTest.pdfJob.findUniqueOrThrow({ where: { id: jobId } });
			expect(job.errorMessage).toBe(PDF_FAILED_NOT_DEBITED_MESSAGE);
		});

		it("provider en échec : le CV n'est pas modifié", async () => {
			const { user, cv } = await createTestCV();
			await seedCredits(user.id);
			const provider: PdfProvider = {
				async generate() {
					throw new ValidationError("KO");
				},
			};
			const service = new PdfJobService(() => provider);
			const { jobId } = await service.start(user.id, { cvId: cv.id, variant: "WITH_LOGO" });

			await service.processJob(jobId);

			const after = await prismaTest.cV.findUniqueOrThrow({ where: { id: cv.id } });
			expect(after.pdfUrl).toBeNull();
			expect(after.pdfVersion).toBe(0);
		});
	});
});
