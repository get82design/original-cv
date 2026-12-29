import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	sendGuestPdfEmail,
	sendPasswordResetEmail,
	sendWithdrawalReceiptEmail,
} from "../../../src/services/mail/mailService";

const env = process.env as Record<string, string | undefined>;
const KEYS = ["VITEST", "NODE_ENV", "RESEND_API_KEY", "EMAIL_FROM"] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, env[k]]));

/** Le service court-circuite l'envoi en test : on simule un environnement de production. */
function asProduction(opts: { apiKey?: string; from?: string } = {}) {
	env.VITEST = "false";
	env.NODE_ENV = "production";
	if (opts.apiKey === undefined) delete env.RESEND_API_KEY;
	else env.RESEND_API_KEY = opts.apiKey;
	if (opts.from === undefined) delete env.EMAIL_FROM;
	else env.EMAIL_FROM = opts.from;
}

// Le client Resend est un singleton de module : on garde la même clé dans tous les tests.
const API_KEY = "re_test_key";

function stubResend(response: { status?: number; body?: unknown } = {}) {
	const mock = vi.fn(
		async (_url: unknown, _init?: RequestInit) =>
			new Response(JSON.stringify(response.body ?? { id: "mail_1" }), {
				status: response.status ?? 200,
				headers: { "Content-Type": "application/json" },
			}),
	);
	vi.stubGlobal("fetch", mock);
	return mock;
}

function sentPayload(mock: ReturnType<typeof stubResend>) {
	const [url, init] = mock.mock.calls[0] as [string, RequestInit];
	return { url, init, body: JSON.parse(init.body as string) as Record<string, string> };
}

describe("mailService", () => {
	let log: ReturnType<typeof vi.spyOn>;
	let error: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		log = vi.spyOn(console, "log").mockImplementation(() => {});
		error = vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		for (const k of KEYS) {
			if (saved[k] === undefined) delete env[k];
			else env[k] = saved[k];
		}
	});

	describe("accusé de réception de rétractation", () => {
		const receipt = {
			to: "ada@test.local",
			reference: "req_1",
			firstName: "<b>Ada</b>",
			lastName: 'O"Neil & <script>alert(1)</script>',
			productLabel: "Pack de crédits",
			purchaseDate: "2026-12-20",
			purchaseReference: "<img src=x onerror=alert(1)>",
			receivedAt: new Date("2026-12-24T23:30:00.000Z"),
		};

		it("contient la déclaration, la date et l'heure de Paris, et échappe chaque saisie", async () => {
			asProduction({ apiKey: API_KEY });
			const fetchMock = stubResend();

			await expect(sendWithdrawalReceiptEmail(receipt)).resolves.toBe(true);

			const { body } = sentPayload(fetchMock);
			expect([body.to].flat()).toEqual(["ada@test.local"]);
			expect(body.html).toContain("25 décembre 2026 à 00:30 (heure de Paris)");
			expect(body.html).toContain("Pack de crédits");
			expect(body.html).toContain("20/12/2026");
			expect(body.html).toContain("req_1");
			expect(body.html).toContain("&lt;b&gt;Ada&lt;/b&gt; O&quot;Neil &amp; &lt;script&gt;");
			expect(body.html).not.toMatch(/<script|<img|<b>/);
			expect(body.subject).toBe("Accusé de réception de votre rétractation");
		});

		it("sans clé ou en test : renvoie false et ne journalise aucune donnée personnelle", async () => {
			const fetchMock = stubResend();
			await expect(sendWithdrawalReceiptEmail(receipt)).resolves.toBe(false);
			asProduction();
			await expect(sendWithdrawalReceiptEmail(receipt)).resolves.toBe(false);

			expect(fetchMock).not.toHaveBeenCalled();
			expect(JSON.stringify(log.mock.calls)).not.toContain("ada@test.local");
		});

		it("erreur Resend → EMAIL_SEND_FAILED", async () => {
			asProduction({ apiKey: API_KEY });
			stubResend({
				status: 422,
				body: { name: "validation_error", message: "x", statusCode: 422 },
			});
			await expect(sendWithdrawalReceiptEmail(receipt)).rejects.toThrow("EMAIL_SEND_FAILED");
		});
	});

	describe("en environnement de test", () => {
		it("sendPasswordResetEmail n'envoie rien et journalise le lien", async () => {
			const fetchMock = stubResend();
			env.RESEND_API_KEY = API_KEY;

			await expect(
				sendPasswordResetEmail("a@test.local", "https://app/reset?t=1"),
			).resolves.toBeUndefined();

			expect(fetchMock).not.toHaveBeenCalled();
			expect(log).toHaveBeenCalledWith(
				"[mail] skip send in test — reset URL:",
				"https://app/reset?t=1",
			);
		});

		it("sendGuestPdfEmail n'envoie rien et journalise le lien", async () => {
			const fetchMock = stubResend();
			env.RESEND_API_KEY = API_KEY;

			await expect(
				sendGuestPdfEmail("a@test.local", "https://app/dl/abc"),
			).resolves.toBeUndefined();

			expect(fetchMock).not.toHaveBeenCalled();
			expect(log).toHaveBeenCalledWith(
				"[mail] RESEND_API_KEY manquant ou test — lien PDF invité:",
				"https://app/dl/abc",
			);
		});

		it("NODE_ENV=test suffit à couper l'envoi, même si VITEST n'est pas « true »", async () => {
			asProduction({ apiKey: API_KEY });
			env.NODE_ENV = "test";
			const fetchMock = stubResend();

			await sendPasswordResetEmail("a@test.local", "https://app/reset");

			expect(fetchMock).not.toHaveBeenCalled();
		});
	});

	describe("en production sans clé API", () => {
		it("sendPasswordResetEmail journalise le lien sans échouer", async () => {
			asProduction();
			const fetchMock = stubResend();

			await expect(
				sendPasswordResetEmail("a@test.local", "https://app/reset?t=2"),
			).resolves.toBeUndefined();

			expect(fetchMock).not.toHaveBeenCalled();
			expect(log).toHaveBeenCalledWith(
				"[mail] RESEND_API_KEY manquant — reset URL:",
				"https://app/reset?t=2",
			);
		});

		it("une clé blanche équivaut à une clé absente", async () => {
			asProduction({ apiKey: "   " });
			const fetchMock = stubResend();

			await sendGuestPdfEmail("a@test.local", "https://app/dl/x");

			expect(fetchMock).not.toHaveBeenCalled();
			expect(log).toHaveBeenCalled();
		});

		it("sendGuestPdfEmail journalise le lien sans échouer", async () => {
			asProduction();
			const fetchMock = stubResend();

			await expect(sendGuestPdfEmail("a@test.local", "https://app/dl/x")).resolves.toBeUndefined();

			expect(fetchMock).not.toHaveBeenCalled();
		});
	});

	describe("en production avec clé API", () => {
		it("sendPasswordResetEmail envoie le mail de réinitialisation", async () => {
			asProduction({ apiKey: API_KEY });
			const fetchMock = stubResend();

			await sendPasswordResetEmail("ada@test.local", "https://app/reset?t=abc");

			const { url, init, body } = sentPayload(fetchMock);
			expect(url).toBe("https://api.resend.com/emails");
			expect(init.method).toBe("POST");
			expect(new Headers(init.headers).get("authorization")).toBe(`Bearer ${API_KEY}`);
			expect([body.to].flat()).toEqual(["ada@test.local"]);
			expect(body.subject).toBe("Réinitialisation de ton mot de passe");
			expect(body.html).toContain('href="https://app/reset?t=abc"');
			expect(body.html).toContain("1 heure");
		});

		it("sendGuestPdfEmail envoie le lien de téléchargement", async () => {
			asProduction({ apiKey: API_KEY });
			const fetchMock = stubResend();

			await sendGuestPdfEmail("visiteur@test.local", "https://app/dl/tok");

			const { body } = sentPayload(fetchMock);
			expect([body.to].flat()).toEqual(["visiteur@test.local"]);
			expect(body.subject).toBe("Votre CV est prêt à télécharger");
			expect(body.html).toContain('href="https://app/dl/tok"');
			expect(body.html).toContain("30 jours");
		});

		it("expéditeur par défaut quand EMAIL_FROM est absent", async () => {
			asProduction({ apiKey: API_KEY });
			const fetchMock = stubResend();

			await sendPasswordResetEmail("a@test.local", "https://app/r");

			expect(sentPayload(fetchMock).body.from).toBe("OriginalCV <onboarding@resend.dev>");
		});

		it("utilise EMAIL_FROM quand il est défini (les deux mails)", async () => {
			asProduction({ apiKey: API_KEY, from: "Support <support@original.cv>" });
			const reset = stubResend();
			await sendPasswordResetEmail("a@test.local", "https://app/r");
			expect(sentPayload(reset).body.from).toBe("Support <support@original.cv>");

			const guest = stubResend();
			await sendGuestPdfEmail("a@test.local", "https://app/d");
			expect(sentPayload(guest).body.from).toBe("Support <support@original.cv>");
		});

		it("erreur Resend → EMAIL_SEND_FAILED et erreur journalisée (reset)", async () => {
			asProduction({ apiKey: API_KEY });
			stubResend({
				status: 422,
				body: { name: "validation_error", message: "Invalid `to` field", statusCode: 422 },
			});

			await expect(sendPasswordResetEmail("pas-un-mail", "https://app/r")).rejects.toThrow(
				"EMAIL_SEND_FAILED",
			);
			expect(error).toHaveBeenCalledWith("[mail] Resend error", expect.anything());
		});

		it("erreur Resend → EMAIL_SEND_FAILED et erreur journalisée (invité)", async () => {
			asProduction({ apiKey: API_KEY });
			stubResend({
				status: 403,
				body: { name: "invalid_api_key", message: "API key is invalid", statusCode: 403 },
			});

			await expect(sendGuestPdfEmail("a@test.local", "https://app/d")).rejects.toThrow(
				"EMAIL_SEND_FAILED",
			);
			expect(error).toHaveBeenCalledWith("[mail] Resend error", expect.anything());
		});
	});
});
