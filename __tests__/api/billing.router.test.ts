import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { cvSlotCreditService } from "../../src/services/billing/cvSlotCreditService";
import { priceQuoteService } from "../../src/services/billing/priceQuoteService";
import { stripeCheckoutService } from "../../src/services/billing/stripeCheckoutService";
import { createTestUser } from "../utils/create-test-user";
import { SALES_CONSENT } from "../utils/sales-consent";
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
		await expect(
			caller.billing.createCreditPackCheckout({ consent: SALES_CONSENT, packId: "p1" }),
		).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.billing.getCvSlotOffer()).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.billing.buyCvSlotWithCredits({ choice: "free" })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(
			caller.billing.createCvSlotCheckout({ consent: SALES_CONSENT }),
		).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(
			caller.billing.createTemplateUnlockCheckout({ consent: SALES_CONSENT, templateId: "t1" }),
		).rejects.toMatchObject({ code: "UNAUTHORIZED" });
		expect(mocks.createCreditPackCheckout).not.toHaveBeenCalled();
		expect(mocks.buyWithCredits).not.toHaveBeenCalled();
	});

	it("quotePrice et quotePacks exigent une session", async () => {
		const caller = await createTestCaller();
		await expect(caller.billing.quotePrice({ kind: "CV_SLOT" })).rejects.toMatchObject({
			code: "UNAUTHORIZED",
		});
		await expect(caller.billing.quotePacks({})).rejects.toMatchObject({ code: "UNAUTHORIZED" });
	});

	it("quotePrice utilise l'id de la session et ne prend aucun montant du client", async () => {
		const spy = vi.spyOn(priceQuoteService, "quoteItem").mockResolvedValue({} as never);
		const caller = await createTestCaller(session);

		await caller.billing.quotePrice({ kind: "CREDIT_PACK", itemId: "p1", code: "WELCOME10" });

		expect(spy).toHaveBeenCalledWith("user-1", {
			kind: "CREDIT_PACK",
			itemId: "p1",
			code: "WELCOME10",
		});
	});

	it("quotePrice refuse un article sans itemId (pack / template)", async () => {
		const caller = await createTestCaller(session);
		await expect(
			// biome-ignore lint/suspicious/noExplicitAny: entrée volontairement invalide
			caller.billing.quotePrice({ kind: "CREDIT_PACK" } as any),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
	});

	it("quotePacks délègue au service avec l'id de la session", async () => {
		const spy = vi.spyOn(priceQuoteService, "quotePacks").mockResolvedValue([]);
		const caller = await createTestCaller(session);

		await caller.billing.quotePacks({ code: "X" });

		expect(spy).toHaveBeenCalledWith("user-1", "X");
	});

	it("listPurchasablePacks délègue au service", async () => {
		mocks.listPurchasablePacks.mockResolvedValue([{ id: "p1" }] as never);
		const caller = await createTestCaller(session);

		await expect(caller.billing.listPurchasablePacks()).resolves.toEqual([{ id: "p1" }]);
	});

	it("createCreditPackCheckout utilise l'id de la session, pas celui du client", async () => {
		mocks.createCreditPackCheckout.mockResolvedValue({ url: "https://stripe.test/c" } as never);
		const caller = await createTestCaller(session);

		const res = await caller.billing.createCreditPackCheckout({
			consent: SALES_CONSENT,
			packId: "pack-9",
		});

		expect(res).toEqual({ url: "https://stripe.test/c" });
		expect(mocks.createCreditPackCheckout).toHaveBeenCalledWith(
			"user-1",
			"pack-9",
			SALES_CONSENT,
			undefined,
		);
	});

	it("createCreditPackCheckout rejette un packId vide (Zod)", async () => {
		const caller = await createTestCaller(session);

		await expect(
			caller.billing.createCreditPackCheckout({ consent: SALES_CONSENT, packId: "" }),
		).rejects.toMatchObject({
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

		await caller.billing.createCvSlotCheckout({ consent: SALES_CONSENT, returnPath: "/cv/abc" });

		expect(mocks.createCvSlotCheckout).toHaveBeenCalledWith(
			"user-1",
			SALES_CONSENT,
			"/cv/abc",
			undefined,
		);
	});

	it("createCvSlotCheckout rejette un returnPath externe (open redirect)", async () => {
		const caller = await createTestCaller(session);

		await expect(
			caller.billing.createCvSlotCheckout({ consent: SALES_CONSENT, returnPath: "//evil.com" }),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		await expect(
			caller.billing.createCvSlotCheckout({
				consent: SALES_CONSENT,
				returnPath: "https://evil.com",
			}),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		expect(mocks.createCvSlotCheckout).not.toHaveBeenCalled();
	});

	it("createTemplateUnlockCheckout transmet templateId et returnPath", async () => {
		mocks.createTemplateUnlockCheckout.mockResolvedValue({ url: "https://stripe.test/t" } as never);
		const caller = await createTestCaller(session);

		await caller.billing.createTemplateUnlockCheckout({
			consent: SALES_CONSENT,
			templateId: "tpl-1",
			returnPath: "/modeles/x",
		});

		expect(mocks.createTemplateUnlockCheckout).toHaveBeenCalledWith(
			"user-1",
			"tpl-1",
			SALES_CONSENT,
			"/modeles/x",
			undefined,
		);
	});

	it("transmet le code promo saisi aux trois Checkouts (jamais un montant)", async () => {
		mocks.createCreditPackCheckout.mockResolvedValue({ url: "u" } as never);
		mocks.createCvSlotCheckout.mockResolvedValue({ url: "u" } as never);
		mocks.createTemplateUnlockCheckout.mockResolvedValue({ url: "u" } as never);
		const caller = await createTestCaller(session);

		await caller.billing.createCreditPackCheckout({
			consent: SALES_CONSENT,
			packId: "pack-9",
			code: "WELCOME10",
		});
		await caller.billing.createCvSlotCheckout({ consent: SALES_CONSENT, code: "WELCOME10" });
		await caller.billing.createTemplateUnlockCheckout({
			consent: SALES_CONSENT,
			templateId: "tpl-1",
			code: "WELCOME10",
		});

		expect(mocks.createCreditPackCheckout).toHaveBeenCalledWith(
			"user-1",
			"pack-9",
			SALES_CONSENT,
			"WELCOME10",
		);
		expect(mocks.createCvSlotCheckout).toHaveBeenCalledWith(
			"user-1",
			SALES_CONSENT,
			undefined,
			"WELCOME10",
		);
		expect(mocks.createTemplateUnlockCheckout).toHaveBeenCalledWith(
			"user-1",
			"tpl-1",
			SALES_CONSENT,
			undefined,
			"WELCOME10",
		);
	});

	it("createTemplateUnlockCheckout rejette un returnPath invalide", async () => {
		const caller = await createTestCaller(session);

		await expect(
			caller.billing.createTemplateUnlockCheckout({
				consent: SALES_CONSENT,
				templateId: "t1",
				returnPath: "//evil.com",
			}),
		).rejects.toMatchObject({ code: "BAD_REQUEST" });
		expect(mocks.createTemplateUnlockCheckout).not.toHaveBeenCalled();
	});
});
