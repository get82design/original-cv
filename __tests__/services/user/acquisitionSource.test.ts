import { describe, expect, it } from "vitest";
import { normalizeAcquisition } from "../../../src/services/user/acquisitionSource";

describe("normalizeAcquisition", () => {
	it("retourne null sans source exploitable", () => {
		expect(normalizeAcquisition(undefined)).toBeNull();
		expect(normalizeAcquisition({})).toBeNull();
		expect(normalizeAcquisition({ source: "   " })).toBeNull();
		// medium / campagne seuls ne suffisent pas
		expect(normalizeAcquisition({ medium: "social", campaign: "x" })).toBeNull();
	});

	it("passe en minuscules et retire les espaces autour", () => {
		expect(
			normalizeAcquisition({ source: "  LinkedIn ", medium: "Social", campaign: "Lancement" }),
		).toEqual({ source: "linkedin", medium: "social", campaign: "lancement" });
	});

	it("garde les domaines et séparateurs usuels", () => {
		expect(normalizeAcquisition({ source: "news.ycombinator.com" })?.source).toBe(
			"news.ycombinator.com",
		);
		expect(normalizeAcquisition({ source: "x", campaign: "spring_sale-2026" })?.campaign).toBe(
			"spring_sale-2026",
		);
	});

	it("écarte les valeurs avec des caractères inattendus (HTML, guillemets, SQL)", () => {
		expect(normalizeAcquisition({ source: "<script>alert(1)</script>" })).toBeNull();
		expect(normalizeAcquisition({ source: "a'; drop table" })).toBeNull();
		// medium invalide : on garde la source, sans medium
		expect(normalizeAcquisition({ source: "ok", medium: "<b>" })).toEqual({
			source: "ok",
			medium: null,
			campaign: null,
		});
	});

	it("tronque à 64 caractères", () => {
		const long = "a".repeat(200);
		expect(normalizeAcquisition({ source: long })?.source).toHaveLength(64);
	});
});
