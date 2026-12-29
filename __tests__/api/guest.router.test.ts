import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";

import { prisma } from "../../lib/prisma";
import { appRouter } from "../../server/api/root";
import { guestPdfService } from "../../src/services/billing/guestPdfService";
import { SALES_CONSENT } from "../utils/sales-consent";

// Les modules sont partagés entre fichiers (isolate: false) : on espionne le singleton
// puis on restaure après chaque test.
const mocks = {} as {
	getOffer: MockInstance<typeof guestPdfService.getOffer>;
	createCheckout: MockInstance<typeof guestPdfService.createCheckout>;
	getStatus: MockInstance<typeof guestPdfService.getStatus>;
	retry: MockInstance<typeof guestPdfService.retry>;
};

const validToken = "a".repeat(32);

function publicCaller(clientIp?: string) {
	return appRouter.createCaller({
		prisma,
		session: null,
		...(clientIp ? { clientIp } : {}),
	});
}

describe("guestRouter", () => {
	beforeEach(() => {
		mocks.getOffer = vi.spyOn(guestPdfService, "getOffer");
		mocks.createCheckout = vi.spyOn(guestPdfService, "createCheckout");
		mocks.getStatus = vi.spyOn(guestPdfService, "getStatus");
		mocks.retry = vi.spyOn(guestPdfService, "retry");
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("getOffer est public et transmet templateId", async () => {
		mocks.getOffer.mockResolvedValue({ priceCents: 299 } as never);

		const res = await publicCaller().guest.getOffer({ templateId: "tpl-1" });

		expect(res).toEqual({ priceCents: 299 });
		expect(mocks.getOffer).toHaveBeenCalledWith("tpl-1");
	});

	it("getOffer rejette un templateId vide (Zod)", async () => {
		await expect(publicCaller().guest.getOffer({ templateId: "" })).rejects.toMatchObject({
			code: "BAD_REQUEST",
		});
		expect(mocks.getOffer).not.toHaveBeenCalled();
	});

	it("createCheckout transmet le CV et l'IP du client pour le rate-limit", async () => {
		mocks.createCheckout.mockResolvedValue({ url: "https://stripe.test/g" } as never);
		const cv = { title: "mon cv" };

		await publicCaller("203.0.113.7").guest.createCheckout({ cv, consent: SALES_CONSENT });

		expect(mocks.createCheckout).toHaveBeenCalledWith(cv, "203.0.113.7", SALES_CONSENT);
	});

	it("createCheckout utilise « unknown » quand l'IP est inconnue", async () => {
		mocks.createCheckout.mockResolvedValue({ url: "https://stripe.test/g" } as never);

		await publicCaller().guest.createCheckout({ cv: {}, consent: SALES_CONSENT });

		expect(mocks.createCheckout).toHaveBeenCalledWith({}, "unknown", SALES_CONSENT);
	});

	it("status transmet le jeton", async () => {
		mocks.getStatus.mockResolvedValue({ status: "PAID" } as never);

		const res = await publicCaller().guest.status({ token: validToken });

		expect(res).toEqual({ status: "PAID" });
		expect(mocks.getStatus).toHaveBeenCalledWith(validToken);
	});

	it("status rejette un jeton trop court ou trop long (Zod)", async () => {
		await expect(publicCaller().guest.status({ token: "court" })).rejects.toMatchObject({
			code: "BAD_REQUEST",
		});
		await expect(publicCaller().guest.status({ token: "x".repeat(101) })).rejects.toMatchObject({
			code: "BAD_REQUEST",
		});
		expect(mocks.getStatus).not.toHaveBeenCalled();
	});

	it("retry transmet le jeton", async () => {
		mocks.retry.mockResolvedValue({ ok: true } as never);

		await publicCaller().guest.retry({ token: validToken });

		expect(mocks.retry).toHaveBeenCalledWith(validToken);
	});

	it("retry rejette un jeton invalide (Zod)", async () => {
		await expect(publicCaller().guest.retry({ token: "court" })).rejects.toMatchObject({
			code: "BAD_REQUEST",
		});
		expect(mocks.retry).not.toHaveBeenCalled();
	});
});
