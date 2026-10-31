import { describe, expect, it } from "vitest";
import { scrollDeltaToReveal } from "@/features/cv-editor/utils/scrollIntoVisibleArea";

describe("scrollDeltaToReveal", () => {
	it("ne bouge pas si l'élément est déjà visible", () => {
		expect(scrollDeltaToReveal({ top: 200, bottom: 300 }, 64, 500)).toBe(0);
	});

	it("remonte la page si l'élément dépasse en haut", () => {
		expect(scrollDeltaToReveal({ top: 20, bottom: 120 }, 64, 500)).toBe(20 - 72);
	});

	it("descend la page si l'élément passe sous le panneau", () => {
		expect(scrollDeltaToReveal({ top: 400, bottom: 520 }, 64, 500)).toBe(520 - 492);
	});

	it("aligne le haut d'un élément plus grand que la zone visible", () => {
		expect(scrollDeltaToReveal({ top: 300, bottom: 1200 }, 64, 500)).toBe(300 - 72);
	});
});
