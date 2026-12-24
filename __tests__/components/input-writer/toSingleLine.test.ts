import { describe, expect, it } from "vitest";
import { toSingleLine } from "@/components/input-writer/input-textarea-cv/toSingleLine";

describe("toSingleLine", () => {
	it("laisse un texte sans saut de ligne inchangé, espaces de saisie compris", () => {
		expect(toSingleLine("Studio Pimento ")).toBe("Studio Pimento ");
		expect(toSingleLine("")).toBe("");
	});

	it("remplace les sauts de ligne collés par une seule espace", () => {
		expect(toSingleLine("Studio\nPimento")).toBe("Studio Pimento");
		expect(toSingleLine("Studio \r\n\r\n Pimento")).toBe("Studio Pimento");
	});
});
