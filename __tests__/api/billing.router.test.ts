import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";

import { cvSlotCreditService } from "../../src/services/billing/cvSlotCreditService";
import { stripeCheckoutService } from "../../src/services/billing/stripeCheckoutService";
import { createTestUser } from "../utils/create-test-user";
import { createTestCaller, createTestSession } from "./helpers/create-test-caller";

// Les modules sont partagés entre fichiers (isolate: false) : on espionne les singletons
// puis on restaure après chaque test.
const mocks = {} as {
	listPurchasablePacks: MockInstance<typeof stripeCheckoutService.listPurchasablePacks>;
	createCreditPackCheckout: MockInstance<typeof stripeCheckoutService.createCreditPackCheckout>;
	createCvSlotCheckout: MockInstance<typeof stripeCheckoutService.createCvSlotCheckout>;
	createTemplateUnlockCheckout: MockInstance<
		typeof stripeCheckoutService.createTemplateUnlockCheckout
	>;
	getOptions: MockInstance<typeof cvSlotCreditService.getOptions>;
	buyWithCredits: MockInstance<typeof cvSlotCreditService.buyWithCredits>;
};

const session = createTestSession({ id: "user-1", email: "u1@test.local" });

describe("billingRouter", () => {
	beforeEach(() => {
		mocks.listPurchasablePacks = vi.spyOn(stripeCheckoutService, "listPurchasablePacks");
		mocks.createCreditPackCheckout = vi.spyOn(stripeCheckoutService, "createCreditPackCheckout");
		mocks.createCvSlotCheckout = vi.spyOn(stripeCheckoutService, "createCvSlotCheckout");
		mocks.createTemplateUnlockCheckout = vi.spyOn(
			stripeCheckoutService,
			"createTemplateUnlockCheckout",
		);
		mocks.getOptions = vi.spyOn(cvSlotCreditService, "getOptions");
		mocks.buyWithCredits = vi.spyOn(cvSlotCreditService, "buyWithCredits");
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("rejette toutes les procédures sans session (UNAUTHORIZED)", async () => {
		const caller = await createTestCaller();

		await expect(caller.billing.listPurchasablePacks()).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.billing.createCreditPackCheckout({ packId: "p1" })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.billing.getCvSlotOffer()).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.billing.buyCvSlotWithCredits({ choice: "free" })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.billing.createCvSlotCheckout({})).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(
			caller.billing.createTemplateUnlockCheckout({ templateId: "t1" }),
		).rejects.toMatchObject({ code: "UNAUTHORIZED" });
		expect(mocks.createCreditPackCheckout).not.toHaveBeenCalled();
		expect(mocks.buyWithCredits).not.toHaveBeenCalled();
	});

	it("listPurchasablePacks délègue au service", async () => {
		mocks.listPurchasablePacks.mockResolvedValue([{ id: "p1" }] as never);
		const caller = await createTestCaller(session);

		await expect(caller.billing.listPurchasablePacks()).resolves.toEqual([{ id: "p1" }]);
	});

	it("createCreditPackCheckout utilise l'id de la session, pas celui du client", async () => {
		mocks.createCreditPackCheckout.mockResolvedValue({ url: "https://stripe.test/c" } as never);
		const caller = await createTestCaller(session);

		const res = await caller.billing.createCreditPackCheckout({ packId: "pack-9" });

		expect(res).toEqual({ url: "https://stripe.test/c" });
		expect(mocks.createCreditPackCheckout).toHaveBeenCalledWith("user-1", "pack-9");
	});

	it("createCreditPackCheckout rejette un packId vide (Zod)", async () => {
		const caller = await createTestCaller(session);

		await expect(caller.billing.createCreditPackCheckout({ packId: "" })).rejects.toMatchObject({
			code: "BAD_REQUEST",
		});
		expect(mocks.createCreditPackCheckout).not.toHaveBeenCalled();
	});

	it("getCvSlotOffer assemble l'offre, les options crédits et le quota du user", async () => {
		const user = await createTestUser();
		mocks.getOptions.mockResolvedValue({ canUseFree: true, canUseCredits: false } as never);
		const caller = await createTestCaller(createTestSession(user));

		const res = await caller.billing.getCvSlotOffer();

		expect(mocks.getOptions).toHaveBeenCalledWith(user.id);
		expect(res).toMatchObject({ canUseFree: true, canUseCredits: false });
		expect(typeof res.priceCents).toBe("number");
		expect(typeof res.available).toBe("boolean");
		expect(typeof res.cvUsed).toBe("number");
		expect(typeof res.cvLimit).toBe("number");
	});

	it("buyCvSlotWithCredits transmet le choix et l'id de session", async () => {
		mocks.buyWithCredits.mockResolvedValue({ ok: true } as never);
		const caller = await createTestCaller(session);

		await caller.billing.buyCvSlotWithCredits({ choice: "paid" });

		expect(mocks.buyWithCredits).toHaveBeenCalledWith("user-1", "paid");
	});

	it("buyCvSlotWithCredits rejette un choix inconnu (Zod)", async () => {
		const caller = await createTestCaller(session);

		await expect(
			// @ts-expect-error valeur volontairement invalide
			caller.billing.buyCvSlotWithCredits({ choice: "gratuit" }),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		expect(mocks.buyWithCredits).not.toHaveBeenCalled();
	});

	it("createCvSlotCheckout transmet returnPath", async () => {
		mocks.createCvSlotCheckout.mockResolvedValue({ url: "https://stripe.test/s" } as never);
		const caller = await createTestCaller(session);

		await caller.billing.createCvSlotCheckout({ returnPath: "/cv/abc" });

		expect(mocks.createCvSlotCheckout).toHaveBeenCalledWith("user-1", "/cv/abc");
	});

	it("createCvSlotCheckout rejette un returnPath externe (open redirect)", async () => {
		const caller = await createTestCaller(session);

		await expect(
			caller.billing.createCvSlotCheckout({ returnPath: "//evil.com" }),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		await expect(
			caller.billing.createCvSlotCheckout({ returnPath: "https://evil.com" }),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		expect(mocks.createCvSlotCheckout).not.toHaveBeenCalled();
	});

	it("createTemplateUnlockCheckout transmet templateId et returnPath", async () => {
		mocks.createTemplateUnlockCheckout.mockResolvedValue({ url: "https://stripe.test/t" } as never);
		const caller = await createTestCaller(session);

		await caller.billing.createTemplateUnlockCheckout({
			templateId: "tpl-1",
			returnPath: "/modeles/x",
		});

		expect(mocks.createTemplateUnlockCheckout).toHaveBeenCalledWith(
			"user-1",
			"tpl-1",
			"/modeles/x",
		);
	});

	it("createTemplateUnlockCheckout rejette un returnPath invalide", async () => {
		const caller = await createTestCaller(session);

		await expect(
			caller.billing.createTemplateUnlockCheckout({ templateId: "t1", returnPath: "//evil.com" }),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		expect(mocks.createTemplateUnlockCheckout).not.toHaveBeenCalled();
	});
});
