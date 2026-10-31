import { describe, expect, it } from "vitest";
import { isPrintEmpty } from "@/features/cv-editor/print/isPrintEmpty";

describe("isPrintEmpty", () => {
	it("considère vide null / undefined / blanc", () => {
		expect(isPrintEmpty(null)).toBe(true);
		expect(isPrintEmpty(undefined)).toBe(true);
		expect(isPrintEmpty("")).toBe(true);
		expect(isPrintEmpty("   ")).toBe(true);
	});

	it("considère non vide un texte utile", () => {
		expect(isPrintEmpty("Paris")).toBe(false);
		expect(isPrintEmpty("  ok  ")).toBe(false);
		expect(isPrintEmpty(0)).toBe(false);
	});
});
