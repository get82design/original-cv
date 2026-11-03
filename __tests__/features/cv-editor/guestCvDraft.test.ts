import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	clearGuestCvDraft,
	hasGuestCvDraft,
	loadGuestCvDraft,
	saveGuestCvDraft,
} from "../../../src/features/cv-editor/utils/guestCvDraft";
import type { CvFormValues } from "../../../src/services/schemas/cvSave.schema";

const KEY = "original-cv:guest-draft";

/** localStorage minimal : l'environnement de test est `node`. */
function installBrowser(opts: { setItemThrows?: boolean } = {}) {
	const store = new Map<string, string>();
	vi.stubGlobal("window", {});
	vi.stubGlobal("localStorage", {
		getItem: (k: string) => store.get(k) ?? null,
		setItem: (k: string, v: string) => {
			if (opts.setItemThrows) throw new Error("QuotaExceededError");
			store.set(k, v);
		},
		removeItem: (k: string) => {
			store.delete(k);
		},
	});
	return store;
}

function cv(over: Record<string, unknown> = {}): CvFormValues {
	return { templateId: "tpl-1", title: "Mon CV", ...over } as unknown as CvFormValues;
}

describe("guestCvDraft", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	describe("avec un navigateur", () => {
		let store: Map<string, string>;

		beforeEach(() => {
			store = installBrowser();
		});

		it("sans brouillon : hasGuestCvDraft false et load null", () => {
			expect(hasGuestCvDraft()).toBe(false);
			expect(loadGuestCvDraft()).toBeNull();
		});

		it("sauvegarde puis recharge le brouillon", () => {
			saveGuestCvDraft(cv({ title: "Brouillon" }));

			expect(hasGuestCvDraft()).toBe(true);
			expect(loadGuestCvDraft()).toMatchObject({ templateId: "tpl-1", title: "Brouillon" });
		});

		it("n'enregistre jamais le cvId", () => {
			saveGuestCvDraft(cv({ cvId: "cv-123" }));

			expect(JSON.parse(store.get(KEY) as string)).not.toHaveProperty("cvId");
			expect(loadGuestCvDraft()?.cvId).toBeUndefined();
		});

		it("garde une photo data URL de taille raisonnable", () => {
			const photo = "data:image/jpeg;base64,AAAA";

			saveGuestCvDraft(cv({ photo }));

			expect(loadGuestCvDraft()?.photo).toBe(photo);
		});

		it("garde une photo à la limite exacte de 400 000 caractères", () => {
			const prefix = "data:image/jpeg;base64,";
			const photo = prefix + "A".repeat(400_000 - prefix.length);

			saveGuestCvDraft(cv({ photo }));

			expect(loadGuestCvDraft()?.photo).toBe(photo);
		});

		it("retire une photo data URL trop lourde", () => {
			const photo = `data:image/jpeg;base64,${"A".repeat(400_000)}`;

			saveGuestCvDraft(cv({ photo }));

			expect(loadGuestCvDraft()).not.toHaveProperty("photo");
		});

		it.each([
			["URL distante", "https://cdn.example/p.png"],
			["chemin relatif", "/img/p.png"],
			["null", null],
		])("retire une photo non data URL (%s)", (_label, photo) => {
			saveGuestCvDraft(cv({ photo }));

			expect(loadGuestCvDraft()).not.toHaveProperty("photo");
		});

		it("load renvoie null quand le JSON stocké est corrompu", () => {
			store.set(KEY, "{pas du json");

			expect(hasGuestCvDraft()).toBe(true);
			expect(loadGuestCvDraft()).toBeNull();
		});

		it("clearGuestCvDraft supprime le brouillon", () => {
			saveGuestCvDraft(cv());

			clearGuestCvDraft();

			expect(hasGuestCvDraft()).toBe(false);
			expect(loadGuestCvDraft()).toBeNull();
		});

		it("save est silencieux quand le quota est dépassé", () => {
			installBrowser({ setItemThrows: true });

			expect(() => saveGuestCvDraft(cv())).not.toThrow();
			expect(hasGuestCvDraft()).toBe(false);
		});
	});

	describe("côté serveur (pas de window)", () => {
		it("load et has sont neutres", () => {
			expect(typeof window).toBe("undefined");
			expect(loadGuestCvDraft()).toBeNull();
			expect(hasGuestCvDraft()).toBe(false);
		});
	});
});
