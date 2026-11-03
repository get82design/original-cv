import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooManyRequestsError, ValidationError } from "../../../src/services/errors";
import * as client from "../../../src/services/france-travail/franceTravailClient";
import {
	clearRomeFicheCache,
	franceTravailRomeService,
} from "../../../src/services/france-travail/franceTravailRomeService";

type GetJson = typeof client.franceTravailGetJson;
type GetJsonOptions = Parameters<GetJson>[0];

const metierRaw = {
	code: "M1805",
	libelle: "Études et développement informatique",
	definition: "D",
};
const ficheRaw = {
	metier: { code: "M1805", libelle: "Fiche libellé" },
	groupesCompetencesMobilisees: [{ competences: [{ libelle: "Coder" }] }],
	groupesSavoirs: [{ savoirs: [{ libelle: "SQL" }] }],
};

const hit = (over: Record<string, unknown> = {}) => ({
	code: "10868",
	libelle: "Développeur",
	metier: { code: "m1805", libelle: "Études" },
	...over,
});

/** Répond selon le chemin appelé ; `overrides` remplace la réponse métier ou fiche. */
function mockRome(overrides: { metier?: unknown; fiche?: unknown } = {}) {
	return vi
		.spyOn(client, "franceTravailGetJson")
		.mockImplementation((async (opts: GetJsonOptions) =>
			opts.path.includes("/metiers/metier/")
				? "metier" in overrides
					? overrides.metier
					: metierRaw
				: "fiche" in overrides
					? overrides.fiche
					: ficheRaw) as GetJson);
}

describe("franceTravailRomeService — cas complémentaires", () => {
	beforeEach(() => {
		clearRomeFicheCache();
		// Garde-fou : un test sans mock du client ne doit jamais appeler l'API réelle.
		vi.stubGlobal(
			"fetch",
			vi.fn(() => {
				throw new Error("Appel réseau interdit dans ce test");
			}),
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		clearRomeFicheCache();
	});

	describe("searchAppellations", () => {
		const search = (raw: unknown, input: { q?: string; limit?: number } = {}) => {
			vi.spyOn(client, "franceTravailGetJson").mockResolvedValue(raw);
			return franceTravailRomeService.searchAppellations({ q: input.q ?? "dev", ...input });
		};

		it.each(["", " ", "a", " a "])(
			"refuse une requête de moins de 2 caractères (%j)",
			async (q) => {
				const spy = vi.spyOn(client, "franceTravailGetJson");

				await expect(franceTravailRomeService.searchAppellations({ q })).rejects.toThrow(
					"Saisis au moins 2 caractères pour rechercher un métier.",
				);
				expect(spy).not.toHaveBeenCalled();
			},
		);

		it("accepte exactement 2 caractères et envoie la requête trimée", async () => {
			const spy = vi.spyOn(client, "franceTravailGetJson").mockResolvedValue({ resultats: [] });

			await franceTravailRomeService.searchAppellations({ q: "  ab  " });

			expect(spy).toHaveBeenCalledWith(
				expect.objectContaining({
					scopeKind: "metiers",
					query: { q: "ab", champs: "libelle,code,metier(libelle,code)" },
				}),
			);
		});

		it("transmet fetchImpl au client quand il est fourni, sinon l'omet", async () => {
			const spy = vi.spyOn(client, "franceTravailGetJson").mockResolvedValue({ resultats: [] });
			const fetchImpl = vi.fn() as unknown as typeof fetch;

			await franceTravailRomeService.searchAppellations({ q: "dev", fetchImpl });
			await franceTravailRomeService.searchAppellations({ q: "dev" });

			expect(spy.mock.calls[0]?.[0]).toHaveProperty("fetchImpl", fetchImpl);
			expect(spy.mock.calls[1]?.[0]).not.toHaveProperty("fetchImpl");
		});

		it("met le code ROME en majuscules et reprend le libellé du métier", async () => {
			const res = await search({ resultats: [hit({ classification: "Cadre" })] });

			expect(res.hits).toEqual([
				{
					appellationCode: "10868",
					appellationLibelle: "Développeur",
					codeRome: "M1805",
					libelleRome: "Études",
					classification: "Cadre",
				},
			]);
		});

		it("libellé du métier absent : retombe sur le code", async () => {
			const res = await search({ resultats: [hit({ metier: { code: "m1805", libelle: "  " } })] });

			expect(res.hits[0]?.libelleRome).toBe("M1805");
		});

		it("ignore les résultats dont le code métier est vide", async () => {
			const res = await search({
				resultats: [hit({ metier: { code: "  " } }), hit({ code: "2", metier: { code: "a1000" } })],
			});

			expect(res.hits.map((h) => h.appellationCode)).toEqual(["2"]);
		});

		it("total : totalResultats quand présent, sinon le nombre de hits valides", async () => {
			expect((await search({ totalResultats: 42, resultats: [hit()] })).total).toBe(42);
			expect((await search({ resultats: [hit(), hit({ code: "2" })] })).total).toBe(2);
			expect((await search({ totalResultats: 0, resultats: [] })).total).toBe(0);
		});

		it("limite à 15 par défaut", async () => {
			const many = Array.from({ length: 20 }, (_, i) => hit({ code: String(i) }));

			const res = await search({ totalResultats: 20, resultats: many });

			expect(res.hits).toHaveLength(15);
			expect(res.total).toBe(20);
		});

		it("respecte la limite demandée", async () => {
			const many = Array.from({ length: 5 }, (_, i) => hit({ code: String(i) }));

			expect((await search({ resultats: many }, { limit: 2 })).hits).toHaveLength(2);
		});

		it("réponse sans résultats → liste vide", async () => {
			expect(await search({})).toEqual({ total: 0, hits: [] });
		});

		it.each([
			["null", null],
			["chaîne", "oops"],
			["résultats non tableau", { resultats: "x" }],
			["hit sans libellé", { resultats: [{ code: "1", metier: { code: "M1805" } }] }],
			["totalResultats négatif", { totalResultats: -1, resultats: [] }],
		])("réponse invalide (%s) → ValidationError", async (_label, raw) => {
			const err = await search(raw).catch((e) => e);

			expect(err).toBeInstanceOf(ValidationError);
			expect(err.message).toBe("Réponse France Travail (appellations) invalide.");
			expect(Array.isArray(err.details)).toBe(true);
		});

		it("réessaie une fois après un 429 puis réussit", async () => {
			const spy = vi
				.spyOn(client, "franceTravailGetJson")
				.mockRejectedValueOnce(new TooManyRequestsError())
				.mockResolvedValueOnce({ resultats: [hit()] });

			const res = await franceTravailRomeService.searchAppellations({ q: "dev" });

			expect(spy).toHaveBeenCalledTimes(2);
			expect(res.hits).toHaveLength(1);
		});

		it("abandonne après deux 429 consécutifs", async () => {
			const spy = vi
				.spyOn(client, "franceTravailGetJson")
				.mockRejectedValue(new TooManyRequestsError());

			await expect(
				franceTravailRomeService.searchAppellations({ q: "dev" }),
			).rejects.toBeInstanceOf(TooManyRequestsError);
			expect(spy).toHaveBeenCalledTimes(2);
		});

		it("ne réessaie pas les autres erreurs", async () => {
			const spy = vi
				.spyOn(client, "franceTravailGetJson")
				.mockRejectedValue(new ValidationError("500"));

			await expect(franceTravailRomeService.searchAppellations({ q: "dev" })).rejects.toThrow(
				"500",
			);
			expect(spy).toHaveBeenCalledTimes(1);
		});
	});

	describe("getFicheByCodeRome", () => {
		it.each(["", " ", "M180", "MM1805", "1805", "M18055", "M18A5", "M 1805"])(
			"refuse le code ROME invalide %j",
			async (code) => {
				const spy = mockRome();

				await expect(franceTravailRomeService.getFicheByCodeRome(code)).rejects.toThrow(
					"Code ROME invalide.",
				);
				expect(spy).not.toHaveBeenCalled();
			},
		);

		it("normalise la casse et les espaces, et appelle métier + fiche avec les bons scopes", async () => {
			const spy = mockRome();

			const dto = await franceTravailRomeService.getFicheByCodeRome(" m1805 ");

			expect(dto.codeRome).toBe("M1805");
			const calls = spy.mock.calls.map(([o]) => o);
			expect(calls).toContainEqual(
				expect.objectContaining({
					path: "/rome-metiers/v1/metiers/metier/M1805",
					scopeKind: "metiers",
				}),
			);
			expect(calls).toContainEqual(
				expect.objectContaining({
					path: "/rome-fiches-metiers/v1/fiches-rome/fiche-metier/M1805",
					scopeKind: "fiches",
				}),
			);
		});

		it("transmet fetchImpl aux deux appels", async () => {
			const spy = mockRome();
			const fetchImpl = vi.fn() as unknown as typeof fetch;

			await franceTravailRomeService.getFicheByCodeRome("M1805", { fetchImpl });

			expect(spy.mock.calls.map(([o]) => o.fetchImpl)).toEqual([fetchImpl, fetchImpl]);
		});

		it("libellé : métier, sinon fiche, sinon code", async () => {
			mockRome();
			expect((await franceTravailRomeService.getFicheByCodeRome("M1805")).libelle).toBe(
				"Études et développement informatique",
			);

			clearRomeFicheCache();
			mockRome({ metier: { code: "M1805", libelle: "  " } });
			expect((await franceTravailRomeService.getFicheByCodeRome("M1805")).libelle).toBe(
				"Fiche libellé",
			);

			clearRomeFicheCache();
			mockRome({ metier: {}, fiche: { groupesCompetencesMobilisees: [] } });
			expect((await franceTravailRomeService.getFicheByCodeRome("M1805")).libelle).toBe("M1805");
		});

		describe("cache (TTL 1 h)", () => {
			const T0 = 1_000_000;
			const TTL = 60 * 60 * 1000;

			it("sert le cache avant l'expiration sans rappeler l'API", async () => {
				const spy = mockRome();
				await franceTravailRomeService.getFicheByCodeRome("M1805", { nowMs: T0 });

				await franceTravailRomeService.getFicheByCodeRome("M1805", { nowMs: T0 + TTL - 1 });

				expect(spy).toHaveBeenCalledTimes(2);
			});

			it("recharge à l'instant d'expiration exact", async () => {
				const spy = mockRome();
				await franceTravailRomeService.getFicheByCodeRome("M1805", { nowMs: T0 });

				await franceTravailRomeService.getFicheByCodeRome("M1805", { nowMs: T0 + TTL });

				expect(spy).toHaveBeenCalledTimes(4);
			});

			it("le cache est par code ROME", async () => {
				const spy = mockRome();
				await franceTravailRomeService.getFicheByCodeRome("M1805");

				await franceTravailRomeService.getFicheByCodeRome("A1101");

				expect(spy).toHaveBeenCalledTimes(4);
			});

			it("le cache est insensible à la casse du code", async () => {
				const spy = mockRome();
				await franceTravailRomeService.getFicheByCodeRome("m1805");

				await franceTravailRomeService.getFicheByCodeRome("M1805");

				expect(spy).toHaveBeenCalledTimes(2);
			});

			it("bypassCache force un nouvel appel puis réactualise le cache", async () => {
				const spy = mockRome();
				await franceTravailRomeService.getFicheByCodeRome("M1805", { nowMs: T0 });

				await franceTravailRomeService.getFicheByCodeRome("M1805", {
					nowMs: T0 + 10,
					bypassCache: true,
				});
				expect(spy).toHaveBeenCalledTimes(4);

				// le cache a été réécrit à T0+10 : encore valide à T0 + TTL
				await franceTravailRomeService.getFicheByCodeRome("M1805", { nowMs: T0 + TTL });
				expect(spy).toHaveBeenCalledTimes(4);
			});

			it("clearRomeFicheCache vide le cache", async () => {
				const spy = mockRome();
				await franceTravailRomeService.getFicheByCodeRome("M1805");

				clearRomeFicheCache();
				await franceTravailRomeService.getFicheByCodeRome("M1805");

				expect(spy).toHaveBeenCalledTimes(4);
			});
		});

		describe("réponses invalides", () => {
			it.each([
				["métier null", { metier: null }],
				["fiche null", { fiche: null }],
				["métier chaîne", { metier: "x" }],
				["fiche tableau", { fiche: [] }],
			])("%s → ValidationError et rien n'est mis en cache", async (_label, overrides) => {
				const spy = mockRome(overrides);

				await expect(franceTravailRomeService.getFicheByCodeRome("M1805")).rejects.toThrow(
					"Réponse France Travail (fiche métier) invalide.",
				);

				spy.mockClear();
				mockRome();
				await franceTravailRomeService.getFicheByCodeRome("M1805");
				expect(vi.mocked(client.franceTravailGetJson)).toHaveBeenCalledTimes(2);
			});
		});

		describe("429", () => {
			it("réessaie chaque appel une fois puis réussit", async () => {
				let metierCalls = 0;
				const spy = vi.spyOn(client, "franceTravailGetJson").mockImplementation((async (
					opts: GetJsonOptions,
				) => {
					if (opts.path.includes("/metiers/metier/")) {
						metierCalls += 1;
						if (metierCalls === 1) throw new TooManyRequestsError();
						return metierRaw;
					}
					return ficheRaw;
				}) as GetJson);

				const dto = await franceTravailRomeService.getFicheByCodeRome("M1805");

				expect(dto.codeRome).toBe("M1805");
				expect(spy).toHaveBeenCalledTimes(3);
			});

			it("429 persistant : erreur propagée", async () => {
				vi.spyOn(client, "franceTravailGetJson").mockRejectedValue(new TooManyRequestsError());

				await expect(franceTravailRomeService.getFicheByCodeRome("M1805")).rejects.toBeInstanceOf(
					TooManyRequestsError,
				);
			});

			it("une autre erreur n'est pas réessayée et remonte telle quelle", async () => {
				const spy = vi
					.spyOn(client, "franceTravailGetJson")
					.mockRejectedValue(new ValidationError("Ressource ROME introuvable"));

				await expect(franceTravailRomeService.getFicheByCodeRome("M1805")).rejects.toThrow(
					"Ressource ROME introuvable",
				);
				// les deux appels partent en parallèle, sans nouvelle tentative
				expect(spy).toHaveBeenCalledTimes(2);
			});
		});
	});
});
