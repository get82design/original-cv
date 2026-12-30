import { describe, expect, it } from "vitest";
import { getDownloadAvailability } from "../../../src/components/dialog/downloadAvailability";

const state = (over: Partial<Parameters<typeof getDownloadAvailability>[0]> = {}) =>
	getDownloadAvailability({
		freeDownloadsRemaining: 2,
		downloadCredits: 1,
		premiumLocked: false,
		dailyLimitReached: false,
		...over,
	});

describe("getDownloadAvailability", () => {
	it("solde disponible : les deux exports sont possibles", () => {
		expect(state()).toEqual({
			canFree: true,
			canPaid: true,
			freeExhausted: false,
			paidExhausted: false,
		});
	});

	it("solde vide : signalé pour chaque type", () => {
		expect(state({ freeDownloadsRemaining: 0, downloadCredits: 0 })).toEqual({
			canFree: false,
			canPaid: false,
			freeExhausted: true,
			paidExhausted: true,
		});
	});

	it.each([{ dailyLimitReached: true }, { premiumLocked: true }])(
		"bloqué par autre chose que le solde (%j) : aucun message de solde ni d'achat",
		(blocked) => {
			for (const credits of [0, 3]) {
				expect(
					state({ ...blocked, freeDownloadsRemaining: credits, downloadCredits: credits }),
				).toEqual({ canFree: false, canPaid: false, freeExhausted: false, paidExhausted: false });
			}
		},
	);
});
