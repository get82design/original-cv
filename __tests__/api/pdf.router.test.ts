import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";

import { pdfJobService } from "../../src/services/pdf/pdfJobService";
import { createTestCaller, createTestSession } from "./helpers/create-test-caller";

// Les modules sont partagés entre fichiers (isolate: false) : on espionne le singleton
// puis on restaure après chaque test.
const mocks = {} as {
	start: MockInstance<typeof pdfJobService.start>;
	getStatus: MockInstance<typeof pdfJobService.getStatus>;
};

const session = createTestSession({ id: "user-1", email: "u1@test.local" });

describe("pdfRouter", () => {
	beforeEach(() => {
		mocks.start = vi.spyOn(pdfJobService, "start");
		mocks.getStatus = vi.spyOn(pdfJobService, "getStatus");
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("start et status rejettent sans session (UNAUTHORIZED)", async () => {
		const caller = await createTestCaller();

		await expect(caller.pdf.start({ cvId: "cv-1", variant: "WITH_LOGO" })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.pdf.status({ jobId: "job-1" })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		expect(mocks.start).not.toHaveBeenCalled();
		expect(mocks.getStatus).not.toHaveBeenCalled();
	});

	it("start sans options facultatives : ne transmet que cvId et variant", async () => {
		mocks.start.mockResolvedValue({ jobId: "job-1" } as never);
		const caller = await createTestCaller(session);

		const res = await caller.pdf.start({ cvId: "cv-1", variant: "WITHOUT_LOGO" });

		expect(res).toEqual({ jobId: "job-1" });
		expect(mocks.start).toHaveBeenCalledWith("user-1", {
			cvId: "cv-1",
			variant: "WITHOUT_LOGO",
		});
	});

	it("start transmet signatureVariant et primaryColorName quand fournis", async () => {
		mocks.start.mockResolvedValue({ jobId: "job-2" } as never);
		const caller = await createTestCaller(session);

		await caller.pdf.start({
			cvId: "cv-1",
			variant: "WITH_LOGO",
			signatureVariant: "band",
			primaryColorName: "  Bleu nuit  ",
		});

		expect(mocks.start).toHaveBeenCalledWith("user-1", {
			cvId: "cv-1",
			variant: "WITH_LOGO",
			signatureVariant: "band",
			primaryColorName: "Bleu nuit",
		});
	});

	it("start rejette une entrée invalide (Zod)", async () => {
		const caller = await createTestCaller(session);

		await expect(caller.pdf.start({ cvId: "", variant: "WITH_LOGO" })).rejects.toMatchObject({
			code: "BAD_REQUEST",
		});
		await expect(
			// @ts-expect-error variante volontairement invalide
			caller.pdf.start({ cvId: "cv-1", variant: "AUTRE" }),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		await expect(
			// @ts-expect-error signature volontairement invalide
			caller.pdf.start({ cvId: "cv-1", variant: "WITH_LOGO", signatureVariant: "x" }),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		expect(mocks.start).not.toHaveBeenCalled();
	});

	it("status transmet l'id de session et le jobId", async () => {
		mocks.getStatus.mockResolvedValue({ status: "DONE" } as never);
		const caller = await createTestCaller(session);

		const res = await caller.pdf.status({ jobId: "job-1" });

		expect(res).toEqual({ status: "DONE" });
		expect(mocks.getStatus).toHaveBeenCalledWith("user-1", "job-1");
	});

	it("status rejette un jobId vide (Zod)", async () => {
		const caller = await createTestCaller(session);

		await expect(caller.pdf.status({ jobId: "" })).rejects.toMatchObject({
			code: "BAD_REQUEST",
		});
		expect(mocks.getStatus).not.toHaveBeenCalled();
	});
});
