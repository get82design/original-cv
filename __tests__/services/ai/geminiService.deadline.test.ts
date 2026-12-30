import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();

vi.mock("@google/generative-ai", () => ({
	GoogleGenerativeAI: class {
		getGenerativeModel() {
			return { generateContent };
		}
	},
}));

const images = [{ mimeType: "image/png" as const, base64: "aaa" }];

/** Se comporte comme le SDK : ne répond jamais, et échoue quand son signal est coupé. */
function neverAnswers(_request: unknown, options: { signal: AbortSignal }) {
	return new Promise((_resolve, reject) => {
		options.signal.addEventListener("abort", () => reject(new Error("fetch failed")));
	});
}

async function load() {
	const { geminiService } = await import("../../../src/services/ai/geminiService");
	return geminiService;
}

describe("geminiService : délai maximum et annulation", () => {
	beforeEach(() => {
		vi.resetModules();
		generateContent.mockReset();
		process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-key";
	});

	it("abandonne quand Gemini ne répond pas, avec un message en français", async () => {
		generateContent.mockImplementation(neverAnswers);
		const service = await load();

		await expect(service.parseCvFromImages(images, { timeoutMs: 30 })).rejects.toMatchObject({
			code: "SERVICE_TIMEOUT",
			message: expect.stringContaining("trop de temps"),
		});
		expect(generateContent).toHaveBeenCalledOnce();
	});

	it("le délai couvre toutes les tentatives, pas chacune", async () => {
		generateContent
			.mockImplementationOnce(async () => {
				await new Promise((resolve) => setTimeout(resolve, 60));
				return { response: { text: () => "pas du json" } };
			})
			.mockImplementation(neverAnswers);
		const service = await load();

		await expect(service.parseCvFromImages(images, { timeoutMs: 30 })).rejects.toMatchObject({
			code: "SERVICE_TIMEOUT",
		});
		expect(generateContent).toHaveBeenCalledOnce();
	});

	it("s'arrête dès que l'utilisateur annule", async () => {
		generateContent.mockImplementation(neverAnswers);
		const service = await load();
		const abort = new AbortController();
		const pending = service.parseCvFromImages(images, { signal: abort.signal });
		abort.abort();

		await expect(pending).rejects.toMatchObject({ code: "CANCELLED" });
	});

	it("n'appelle pas Gemini si la demande est déjà annulée", async () => {
		const service = await load();

		await expect(
			service.parseCvFromImages(images, { signal: AbortSignal.abort() }),
		).rejects.toMatchObject({ code: "CANCELLED" });
		expect(generateContent).not.toHaveBeenCalled();
	});

	it("les fonctions payantes ont aussi un délai", async () => {
		generateContent.mockResolvedValue({ response: { text: () => "{}" } });
		const service = await load();
		await service.reviewCv("Mon CV").catch(() => undefined);

		expect(generateContent.mock.calls[0]?.[1]).toEqual({ signal: expect.any(AbortSignal) });
	});

	it("une autre erreur reste inchangée", async () => {
		generateContent.mockRejectedValue(new Error("clé refusée"));
		const service = await load();

		await expect(service.parseCvFromImages(images)).rejects.toThrow("clé refusée");
	});
});
