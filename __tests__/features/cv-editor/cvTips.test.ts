import { describe, expect, it } from "vitest";
import { CV_TIP_GROUPS } from "@/features/cv-editor/component/dialog/cvTips";

describe("CV_TIP_GROUPS", () => {
	const tips = CV_TIP_GROUPS.flatMap((g) => g.tips);

	it("a des identifiants de groupe uniques", () => {
		const ids = CV_TIP_GROUPS.map((g) => g.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it("a des identifiants de tip uniques (clé de rendu stable)", () => {
		const ids = tips.map((t) => t.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it("n'a ni groupe vide ni titre/texte vide", () => {
		for (const group of CV_TIP_GROUPS) {
			expect(group.tips.length).toBeGreaterThan(0);
			expect(group.title.trim()).not.toBe("");
			expect(group.icon.trim()).not.toBe("");
		}
		for (const tip of tips) {
			expect(tip.title.trim()).not.toBe("");
			expect(tip.text.trim()).not.toBe("");
		}
	});

	it("mentionne « compte requis » sur chaque action IA payante", () => {
		const group = CV_TIP_GROUPS.find((g) => g.id === "ia");
		expect(group).toBeDefined();
		const payantes = group?.tips.filter((t) => t.id !== "ia-onglet-dock") ?? [];
		expect(payantes.length).toBe(5);
		for (const tip of payantes) {
			expect(tip.text.toLowerCase()).toContain("compte requis");
		}
	});

	it("n'affiche aucun montant de crédits (tarifs en base, modifiables en admin)", () => {
		for (const tip of tips) {
			expect(tip.text).not.toMatch(/\d+\s*cr[ée]dits?/i);
		}
	});

	it("garde des dimensions valides quand un tip a une illustration", () => {
		for (const tip of tips) {
			if (!tip.media) continue;
			expect(tip.media.width).toBeGreaterThan(0);
			expect(tip.media.height).toBeGreaterThan(0);
			expect(tip.media.alt.trim()).not.toBe("");
		}
	});
});
