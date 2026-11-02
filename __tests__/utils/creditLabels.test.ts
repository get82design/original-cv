import { describe, expect, it } from "vitest";
import { creditName, formatCredits } from "@/utils/creditLabels";

describe("creditLabels", () => {
	it("accorde le nom au nombre", () => {
		expect(creditName("paid", 1)).toBe("Original");
		expect(creditName("paid", 2)).toBe("Originals");
		expect(creditName("free", 0)).toBe("Mini");
		expect(creditName("free", 3)).toBe("Minis");
	});

	it("formate quantité + nom", () => {
		expect(formatCredits("paid", 1)).toBe("1 Original");
		expect(formatCredits("free", 5)).toBe("5 Minis");
	});
});
