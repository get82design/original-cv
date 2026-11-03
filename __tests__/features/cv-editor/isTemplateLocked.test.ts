import { describe, expect, it } from "vitest";

import { isTemplateLocked } from "../../../src/features/cv-editor/utils/isTemplateLocked";

describe("isTemplateLocked", () => {
	it("verrouillé : premium non débloqué", () => {
		expect(isTemplateLocked({ id: "t1", isPremium: true }, new Set())).toBe(true);
		expect(isTemplateLocked({ id: "t1", isPremium: true }, new Set(["autre"]))).toBe(true);
	});

	it("déverrouillé : premium présent dans les modèles débloqués", () => {
		expect(isTemplateLocked({ id: "t1", isPremium: true }, new Set(["t1"]))).toBe(false);
	});

	it("jamais verrouillé : modèle gratuit, débloqué ou non", () => {
		expect(isTemplateLocked({ id: "t1", isPremium: false }, new Set())).toBe(false);
		expect(isTemplateLocked({ id: "t1", isPremium: false }, new Set(["t1"]))).toBe(false);
	});
});
