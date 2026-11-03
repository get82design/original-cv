import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BrowserlessPdfProvider } from "@/services/pdf/browserlessPdfProvider";
import { FakePdfProvider } from "@/services/pdf/fakePdfProvider";
import {
	createPdfProviderFromEnv,
	getPdfProvider,
	resetPdfProviderForTests,
} from "@/services/pdf/getPdfProvider";

const env = (e: Record<string, string>) => e as unknown as NodeJS.ProcessEnv;

describe("createPdfProviderFromEnv", () => {
	it("browserless + token → BrowserlessPdfProvider", () => {
		const p = createPdfProviderFromEnv(
			env({ PDF_PROVIDER: "browserless", BROWSERLESS_TOKEN: "t" }),
		);

		expect(p).toBeInstanceOf(BrowserlessPdfProvider);
	});

	it("tolère la casse et les espaces", () => {
		const p = createPdfProviderFromEnv(
			env({ PDF_PROVIDER: "  BrowserLess ", BROWSERLESS_TOKEN: "  t  " }),
		);

		expect(p).toBeInstanceOf(BrowserlessPdfProvider);
	});

	it("token blanc → Fake", () => {
		expect(
			createPdfProviderFromEnv(env({ PDF_PROVIDER: "browserless", BROWSERLESS_TOKEN: "   " })),
		).toBeInstanceOf(FakePdfProvider);
	});

	it("token sans PDF_PROVIDER=browserless → Fake", () => {
		expect(createPdfProviderFromEnv(env({ BROWSERLESS_TOKEN: "t" }))).toBeInstanceOf(
			FakePdfProvider,
		);
		expect(
			createPdfProviderFromEnv(env({ PDF_PROVIDER: "fake", BROWSERLESS_TOKEN: "t" })),
		).toBeInstanceOf(FakePdfProvider);
	});

	it("environnement vide → Fake", () => {
		expect(createPdfProviderFromEnv(env({}))).toBeInstanceOf(FakePdfProvider);
	});

	it("utilise BROWSERLESS_URL, sinon l'URL de production par défaut", async () => {
		const custom = createPdfProviderFromEnv(
			env({
				PDF_PROVIDER: "browserless",
				BROWSERLESS_TOKEN: "t",
				BROWSERLESS_URL: " https://custom.example ",
			}),
		);
		const byDefault = createPdfProviderFromEnv(
			env({ PDF_PROVIDER: "browserless", BROWSERLESS_TOKEN: "t" }),
		);

		expect((custom as unknown as { baseUrl: string }).baseUrl).toBe("https://custom.example");
		expect((byDefault as unknown as { baseUrl: string }).baseUrl).toBe(
			"https://production-sfo.browserless.io",
		);
	});
});

describe("getPdfProvider (singleton)", () => {
	const saved = {
		PDF_PROVIDER: process.env.PDF_PROVIDER,
		BROWSERLESS_TOKEN: process.env.BROWSERLESS_TOKEN,
	};

	beforeEach(() => {
		resetPdfProviderForTests();
	});

	afterEach(() => {
		resetPdfProviderForTests();
		for (const [k, v] of Object.entries(saved)) {
			if (v === undefined) delete process.env[k];
			else process.env[k] = v;
		}
	});

	it("renvoie la même instance tant qu'il n'est pas réinitialisé", () => {
		process.env.PDF_PROVIDER = "fake";

		expect(getPdfProvider()).toBe(getPdfProvider());
	});

	it("ne relit pas l'environnement après le premier appel, mais le fait après reset", () => {
		process.env.PDF_PROVIDER = "fake";
		const first = getPdfProvider();
		process.env.PDF_PROVIDER = "browserless";
		process.env.BROWSERLESS_TOKEN = "t";

		expect(getPdfProvider()).toBe(first);

		resetPdfProviderForTests();
		expect(getPdfProvider()).toBeInstanceOf(BrowserlessPdfProvider);
	});
});
