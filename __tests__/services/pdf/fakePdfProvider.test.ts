import { describe, expect, it } from "vitest";
import { FakePdfProvider } from "@/services/pdf/fakePdfProvider";
import { createPdfProviderFromEnv } from "@/services/pdf/getPdfProvider";

describe("FakePdfProvider", () => {
	it("génère un buffer PDF valide (%PDF)", async () => {
		const provider = new FakePdfProvider();
		const buffer = await provider.generate({
			renderUrl: "http://localhost/render/cv/x",
			timeoutMs: 1_000,
			title: "Mon CV",
		});
		expect(buffer.subarray(0, 4).toString("utf8")).toBe("%PDF");
		expect(buffer.toString("utf8")).toContain("Mon CV");
	});

	it("factory sans Browserless → Fake", () => {
		const provider = createPdfProviderFromEnv({
			PDF_PROVIDER: "fake",
		} as unknown as NodeJS.ProcessEnv);
		expect(provider).toBeInstanceOf(FakePdfProvider);
	});

	it("factory browserless sans token → Fake", () => {
		const provider = createPdfProviderFromEnv({
			PDF_PROVIDER: "browserless",
			BROWSERLESS_TOKEN: "",
		} as unknown as NodeJS.ProcessEnv);
		expect(provider).toBeInstanceOf(FakePdfProvider);
	});
});
