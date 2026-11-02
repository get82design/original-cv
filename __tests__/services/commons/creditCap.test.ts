import { describe, expect, it } from "vitest";
import {
	assertPackFitsCap,
	clampGifts,
	clampGrant,
	creditRoom,
	MAX_CREDIT_BALANCE,
} from "../../../src/services/commons/creditCap";
import { ValidationError } from "../../../src/services/errors";

describe("creditRoom / clampGrant", () => {
	it("le plafond vaut 50", () => {
		expect(MAX_CREDIT_BALANCE).toBe(50);
	});

	it("place restante jamais négative, même au-dessus du plafond", () => {
		expect(creditRoom(0)).toBe(50);
		expect(creditRoom(48)).toBe(2);
		expect(creditRoom(50)).toBe(0);
		expect(creditRoom(70)).toBe(0);
	});

	it("tronque le cadeau à la place restante, sans jamais retirer", () => {
		expect(clampGrant(10, 5)).toBe(5);
		expect(clampGrant(48, 5)).toBe(2);
		expect(clampGrant(50, 5)).toBe(0);
		expect(clampGrant(70, 5)).toBe(0);
	});
});

describe("clampGifts", () => {
	it("tronque chaque solde séparément", () => {
		expect(
			clampGifts(
				{ downloadCredits: 49, freeDownloadsRemaining: 0 },
				{ downloadCredits: 3, freeDownloads: 3 },
			),
		).toEqual({ downloadCredits: 1, freeDownloads: 3 });
	});
});

describe("assertPackFitsCap", () => {
	const balances = { downloadCredits: 10, freeDownloadsRemaining: 5 };

	it("accepte un pack qui tient exactement au plafond", () => {
		expect(() =>
			assertPackFitsCap(balances, { downloadCredits: 40, freeDownloads: 45 }),
		).not.toThrow();
	});

	it("refuse si les crédits payants dépasseraient le plafond", () => {
		expect(() => assertPackFitsCap(balances, { downloadCredits: 41, freeDownloads: 0 })).toThrow(
			ValidationError,
		);
		expect(() => assertPackFitsCap(balances, { downloadCredits: 41, freeDownloads: 0 })).toThrow(
			/Plafond de 50 Originals atteint : vous en avez 10/,
		);
	});

	it("refuse si les téléchargements gratuits dépasseraient le plafond", () => {
		expect(() => assertPackFitsCap(balances, { downloadCredits: 1, freeDownloads: 46 })).toThrow(
			/avec logo atteint/,
		);
	});

	it("refuse un pack plus gros que le plafond, même sur un compte vide", () => {
		expect(() =>
			assertPackFitsCap(
				{ downloadCredits: 0, freeDownloadsRemaining: 0 },
				{ downloadCredits: 51, freeDownloads: 0 },
			),
		).toThrow(/ne peut pas être acheté/);
	});
});
