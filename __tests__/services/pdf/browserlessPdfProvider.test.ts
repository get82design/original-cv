import { afterEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/services/errors";
import { BrowserlessPdfProvider } from "@/services/pdf/browserlessPdfProvider";

const input = { renderUrl: "https://app.example/print/cv-1?t=abc", timeoutMs: 5_000, title: "CV" };
const pdf = Buffer.from("%PDF-1.4\nfake");

function stubFetch(impl: (url: string, init: RequestInit) => Promise<Response>) {
	const mock = vi.fn(impl);
	vi.stubGlobal("fetch", mock);
	return mock;
}

describe("BrowserlessPdfProvider", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("appelle /pdf avec le token encodé, sans double slash final", async () => {
		const fetchMock = stubFetch(async () => new Response(pdf, { status: 200 }));

		const out = await new BrowserlessPdfProvider("t k/é", "https://bl.example/").generate(input);

		expect(out.subarray(0, 4).toString("utf8")).toBe("%PDF");
		const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
		expect(url).toBe(`https://bl.example/pdf?token=${encodeURIComponent("t k/é")}`);
		expect(init.method).toBe("POST");
		expect(init.headers).toEqual({ "Content-Type": "application/json" });
	});

	it("envoie l'URL de rendu, le cadre de l'éditeur et l'attente data-pdf-ready", async () => {
		const fetchMock = stubFetch(async () => new Response(pdf, { status: 200 }));

		await new BrowserlessPdfProvider("tok", "https://bl.example").generate(input);

		const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
		const body = JSON.parse(init.body as string);
		expect(body.url).toBe(input.renderUrl);
		expect(body.options).toMatchObject({
			width: "940px",
			height: "1300px",
			printBackground: true,
			margin: { top: 0, right: 0, bottom: 0, left: 0 },
		});
		expect(body.gotoOptions).toEqual({ waitUntil: "networkidle2", timeout: 5_000 });
		expect(body.waitForSelector).toEqual({
			selector: '[data-pdf-ready="true"]',
			timeout: 5_000,
		});
	});

	it("réponse HTTP en erreur → ValidationError avec le code et un extrait du détail", async () => {
		stubFetch(async () => new Response("x".repeat(500), { status: 503 }));

		const err = await new BrowserlessPdfProvider("tok", "https://bl.example")
			.generate(input)
			.catch((e) => e);

		expect(err).toBeInstanceOf(ValidationError);
		expect(err.message).toContain("Browserless 503");
		expect(err.message).toContain("x".repeat(200));
		expect(err.message).not.toContain("x".repeat(201));
	});

	it("réponse HTTP en erreur sans corps lisible → message sans détail", async () => {
		stubFetch(
			async () =>
				({
					ok: false,
					status: 500,
					text: async () => {
						throw new Error("stream");
					},
				}) as unknown as Response,
		);

		await expect(
			new BrowserlessPdfProvider("tok", "https://bl.example").generate(input),
		).rejects.toThrow(/^Échec de génération PDF \(Browserless 500\)$/);
	});

	it.each([
		["trop court", Buffer.from("%PD")],
		["sans en-tête %PDF", Buffer.from("<html>not a pdf</html>")],
		["vide", Buffer.alloc(0)],
	])("corps invalide (%s) → ValidationError", async (_label, body) => {
		stubFetch(async () => new Response(body, { status: 200 }));

		await expect(
			new BrowserlessPdfProvider("tok", "https://bl.example").generate(input),
		).rejects.toThrow("Réponse Browserless invalide (pas un PDF).");
	});

	it("délai dépassé → ValidationError dédiée", async () => {
		stubFetch(
			(_url, init) =>
				new Promise((_resolve, reject) => {
					init.signal?.addEventListener("abort", () => {
						const e = new Error("aborted");
						e.name = "AbortError";
						reject(e);
					});
				}),
		);

		const err = await new BrowserlessPdfProvider("tok", "https://bl.example")
			.generate({ ...input, timeoutMs: 10 })
			.catch((e) => e);

		expect(err).toBeInstanceOf(ValidationError);
		expect(err.message).toBe("Délai dépassé lors de la génération du PDF.");
	});

	it("erreur réseau → message Browserless avec la cause", async () => {
		stubFetch(async () => {
			throw new Error("ECONNREFUSED");
		});

		await expect(
			new BrowserlessPdfProvider("tok", "https://bl.example").generate(input),
		).rejects.toThrow("Erreur Browserless : ECONNREFUSED");
	});

	it("rejet non-Error → message inconnu", async () => {
		stubFetch(async () => {
			throw "boom";
		});

		await expect(
			new BrowserlessPdfProvider("tok", "https://bl.example").generate(input),
		).rejects.toThrow("Erreur Browserless inconnue.");
	});

	it("nettoie le timer (pas de timer en attente après succès)", async () => {
		vi.useFakeTimers();
		try {
			stubFetch(async () => new Response(pdf, { status: 200 }));

			await new BrowserlessPdfProvider("tok", "https://bl.example").generate(input);

			expect(vi.getTimerCount()).toBe(0);
		} finally {
			vi.useRealTimers();
		}
	});
});
