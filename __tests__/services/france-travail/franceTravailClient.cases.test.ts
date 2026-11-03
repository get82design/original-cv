import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	AuthenticationError,
	TooManyRequestsError,
	ValidationError,
} from "../../../src/services/errors";
import type { AppError } from "../../../src/services/errors/AppError";
import * as auth from "../../../src/services/france-travail/franceTravailAuth";
import {
	FRANCE_TRAVAIL_API_BASE,
	franceTravailGetJson,
	SCOPE_BY_KIND,
} from "../../../src/services/france-travail/franceTravailClient";

type FakeRes = {
	status?: number;
	ok?: boolean;
	headers?: Record<string, string>;
	json?: () => Promise<unknown>;
};

function fakeFetch(res: FakeRes = {}) {
	const status = res.status ?? 200;
	return vi.fn().mockResolvedValue({
		status,
		ok: res.ok ?? (status >= 200 && status < 300),
		headers: { get: (k: string) => res.headers?.[k] ?? null },
		json: res.json ?? (async () => ({})),
	});
}

const asFetch = (f: ReturnType<typeof vi.fn>) => f as unknown as typeof fetch;

const brokenJson = async () => {
	throw new SyntaxError("Unexpected token");
};

describe("franceTravailGetJson — cas complémentaires", () => {
	let tokenSpy: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		tokenSpy = vi.spyOn(auth, "getFranceTravailAccessToken").mockResolvedValue("tok");
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("construction de l'URL", () => {
		const urlOf = async (options: Parameters<typeof franceTravailGetJson>[0]) => {
			const f = fakeFetch();
			await franceTravailGetJson({ ...options, fetchImpl: asFetch(f) });
			return f.mock.calls[0]?.[0] as string;
		};

		it("préfixe la base partenaire pour un chemin avec slash", async () => {
			expect(await urlOf({ path: "/a/b" })).toBe(`${FRANCE_TRAVAIL_API_BASE}/a/b`);
		});

		it("ajoute le slash manquant", async () => {
			expect(await urlOf({ path: "a/b" })).toBe(`${FRANCE_TRAVAIL_API_BASE}/a/b`);
		});

		it("garde une URL absolue telle quelle", async () => {
			expect(await urlOf({ path: "https://autre.example/x" })).toBe("https://autre.example/x");
		});

		it("ajoute les paramètres, convertit les nombres et ignore les undefined", async () => {
			const url = new URL(
				await urlOf({ path: "/a", query: { q: "dev web", limit: 5, vide: undefined } }),
			);

			expect(url.searchParams.get("q")).toBe("dev web");
			expect(url.searchParams.get("limit")).toBe("5");
			expect(url.searchParams.has("vide")).toBe(false);
		});

		it("encode les caractères spéciaux et conserve 0", async () => {
			const url = new URL(await urlOf({ path: "/a", query: { q: "é&=x", n: 0 } }));

			expect(url.searchParams.get("q")).toBe("é&=x");
			expect(url.searchParams.get("n")).toBe("0");
		});
	});

	describe("authentification et scope", () => {
		it("scope « combined » par défaut", async () => {
			const f = fakeFetch();

			await franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) });

			expect(tokenSpy).toHaveBeenCalledWith(SCOPE_BY_KIND.combined, expect.anything());
		});

		it.each(["metiers", "fiches", "combined"] as const)(
			"scope %s transmis au token",
			async (kind) => {
				const f = fakeFetch();

				await franceTravailGetJson({ path: "/a", scopeKind: kind, fetchImpl: asFetch(f) });

				expect(tokenSpy).toHaveBeenCalledWith(SCOPE_BY_KIND[kind], { fetchImpl: f });
			},
		);

		it("n'appelle pas l'authentification quand un token est fourni", async () => {
			const f = fakeFetch();

			await franceTravailGetJson({ path: "/a", accessToken: "fourni", fetchImpl: asFetch(f) });

			expect(tokenSpy).not.toHaveBeenCalled();
			const init = f.mock.calls[0]?.[1] as RequestInit;
			expect((init.headers as Record<string, string>).Authorization).toBe("Bearer fourni");
		});

		it("envoie GET avec Accept JSON", async () => {
			const f = fakeFetch();

			await franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) });

			const init = f.mock.calls[0]?.[1] as RequestInit;
			expect(init.method).toBe("GET");
			expect((init.headers as Record<string, string>).Accept).toBe("application/json");
		});

		it("propage l'échec d'authentification sans appeler l'API", async () => {
			tokenSpy.mockRejectedValueOnce(new AuthenticationError("token KO"));
			const f = fakeFetch();

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"token KO",
			);
			expect(f).not.toHaveBeenCalled();
		});
	});

	describe("429", () => {
		it("expose Retry-After dans les détails", async () => {
			const f = fakeFetch({ status: 429, headers: { "Retry-After": "2" } });

			const err = await franceTravailGetJson<never>({ path: "/a", fetchImpl: asFetch(f) }).catch(
				(e: AppError) => e,
			);

			expect(err).toBeInstanceOf(TooManyRequestsError);
			expect(err.details).toEqual({ retryAfter: "2" });
		});

		it("sans Retry-After : pas de détails", async () => {
			const f = fakeFetch({ status: 429 });

			const err = await franceTravailGetJson<never>({ path: "/a", fetchImpl: asFetch(f) }).catch(
				(e: AppError) => e,
			);

			expect(err).toBeInstanceOf(TooManyRequestsError);
			expect(err.details).toBeUndefined();
			expect(err.message).toContain("limite temporairement");
		});
	});

	describe("401 / 403", () => {
		it.each([401, 403])("%i : message du corps (champ message)", async (status) => {
			const f = fakeFetch({ status, json: async () => ({ message: "Scope manquant" }) });

			const err = await franceTravailGetJson<never>({ path: "/a", fetchImpl: asFetch(f) }).catch(
				(e: AppError) => e,
			);

			expect(err).toBeInstanceOf(AuthenticationError);
			expect(err.message).toContain("Accès France Travail refusé (Scope manquant)");
		});

		it("utilise le champ error à défaut de message", async () => {
			const f = fakeFetch({ status: 403, json: async () => ({ error: "invalid_scope" }) });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"(invalid_scope)",
			);
		});

		it("message prioritaire sur error", async () => {
			const f = fakeFetch({
				status: 401,
				json: async () => ({ message: "M", error: "E" }),
			});

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"(M)",
			);
		});

		it("corps illisible : retombe sur le code HTTP", async () => {
			const f = fakeFetch({ status: 401, json: brokenJson });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"(HTTP 401)",
			);
		});

		it("corps sans message ni error : retombe sur le code HTTP", async () => {
			const f = fakeFetch({ status: 403, json: async () => ({}) });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"(HTTP 403)",
			);
		});

		it("mentionne les souscriptions API ROME", async () => {
			const f = fakeFetch({ status: 403 });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"souscriptions API ROME",
			);
		});
	});

	describe("404, autres erreurs et 204", () => {
		it("404 → ValidationError dédiée", async () => {
			const f = fakeFetch({ status: 404 });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"Ressource ROME introuvable auprès de France Travail.",
			);
		});

		it("500 : détail du corps", async () => {
			const f = fakeFetch({ status: 500, json: async () => ({ message: "Panne interne" }) });

			const err = await franceTravailGetJson<never>({ path: "/a", fetchImpl: asFetch(f) }).catch(
				(e: AppError) => e,
			);

			expect(err).toBeInstanceOf(ValidationError);
			expect(err.message).toBe("Erreur France Travail : Panne interne");
		});

		it("500 : champ error à défaut de message", async () => {
			const f = fakeFetch({ status: 502, json: async () => ({ error: "bad_gateway" }) });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"Erreur France Travail : bad_gateway",
			);
		});

		it("500 : corps illisible → code HTTP", async () => {
			const f = fakeFetch({ status: 503, json: brokenJson });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"Erreur France Travail : HTTP 503",
			);
		});

		it("400 est traité comme une erreur générique", async () => {
			const f = fakeFetch({ status: 400, json: async () => ({ message: "Paramètre invalide" }) });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"Erreur France Travail : Paramètre invalide",
			);
		});

		it("204 → réponse vide refusée", async () => {
			const f = fakeFetch({ status: 204 });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"Réponse France Travail vide.",
			);
		});

		it("réseau coupé : l'erreur remonte telle quelle", async () => {
			const f = vi.fn().mockRejectedValue(new Error("ECONNRESET"));

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				"ECONNRESET",
			);
		});

		it("200 avec JSON illisible : l'erreur de parsing remonte", async () => {
			const f = fakeFetch({ status: 200, json: brokenJson });

			await expect(franceTravailGetJson({ path: "/a", fetchImpl: asFetch(f) })).rejects.toThrow(
				SyntaxError,
			);
		});
	});

	it("utilise fetch global quand fetchImpl est absent", async () => {
		const f = fakeFetch({ json: async () => ({ ok: 1 }) });
		vi.stubGlobal("fetch", f);
		try {
			const data = await franceTravailGetJson<{ ok: number }>({ path: "/a", accessToken: "t" });

			expect(data.ok).toBe(1);
			expect(f).toHaveBeenCalledOnce();
		} finally {
			vi.unstubAllGlobals();
		}
	});
});
