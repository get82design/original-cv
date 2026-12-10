import { describe, expect, it } from "vitest";
import {
	acquisitionFromQuery,
	readAcquisition,
	withAcquisition,
} from "../../../src/features/auth/acquisitionFromUrl";

describe("readAcquisition", () => {
	const own = "originalcv.fr";

	it("préfère les UTM au referrer", () => {
		expect(
			readAcquisition(
				{ utm_source: "linkedin", utm_medium: "social", utm_campaign: "lancement" },
				"https://news.ycombinator.com/item?id=1",
				own,
			),
		).toEqual({ source: "linkedin", medium: "social", campaign: "lancement" });
	});

	it("sans UTM, utilise le domaine du referrer externe (www retiré, medium referral)", () => {
		expect(readAcquisition({}, "https://www.google.com/search?q=cv", own)).toEqual({
			source: "google.com",
			medium: "referral",
		});
	});

	it("ignore un referrer interne (avec ou sans www / port)", () => {
		expect(readAcquisition({}, "https://originalcv.fr/", own)).toBeUndefined();
		expect(readAcquisition({}, "https://www.originalcv.fr/modeles", own)).toBeUndefined();
		expect(readAcquisition({}, "http://localhost:3001/", "localhost:3001")).toBeUndefined();
	});

	it("ignore un referrer vide ou invalide", () => {
		expect(readAcquisition({}, "", own)).toBeUndefined();
		expect(readAcquisition({}, "pas une url", own)).toBeUndefined();
	});

	it("prend la première valeur d'un paramètre répété et ignore les vides", () => {
		expect(readAcquisition({ utm_source: ["a", "b"] }, "", own)).toEqual({ source: "a" });
		expect(readAcquisition({ utm_source: "  " }, "", own)).toBeUndefined();
	});
});

describe("acquisitionFromQuery", () => {
	it("n'utilise jamais le referrer : sans utm_source, rien", () => {
		expect(acquisitionFromQuery({ utm_medium: "social" })).toBeUndefined();
	});
});

describe("withAcquisition", () => {
	it("ajoute les paramètres utm_* au chemin", () => {
		expect(withAcquisition("/", { source: "linkedin", medium: "social" })).toBe(
			"/?utm_source=linkedin&utm_medium=social",
		);
	});

	it("utilise & si le chemin a déjà une query et encode les valeurs", () => {
		expect(withAcquisition("/cv/0?x=1", { source: "a b" })).toBe("/cv/0?x=1&utm_source=a+b");
	});

	it("sans source, laisse le chemin intact", () => {
		expect(withAcquisition("/cv/0", undefined)).toBe("/cv/0");
	});
});
