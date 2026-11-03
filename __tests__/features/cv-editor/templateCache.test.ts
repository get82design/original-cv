import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	clearTemplateCache,
	loadTemplateSnapshot,
	saveTemplateSnapshot,
} from "../../../src/features/cv-editor/utils/templateCache";
import type { CvFormValues } from "../../../src/services/schemas/cvSave.schema";

const KEY = "original-cv:template-cache";

/** localStorage minimal : l'environnement de test est `node`. */
function installStorage() {
	const store = new Map<string, string>();
	vi.stubGlobal("localStorage", {
		getItem: (k: string) => store.get(k) ?? null,
		setItem: (k: string, v: string) => {
			store.set(k, v);
		},
		removeItem: (k: string) => {
			store.delete(k);
		},
	});
	return store;
}

const style = (n: number) => ({ sizeModel: `${n}px`, weightModel: 400, colorSelect: "black" });

function cv(over: Record<string, unknown> = {}): CvFormValues {
	return {
		templateId: "tpl-1",
		title: "Mon CV",
		layoutGeneral: { layout: { marge: "md" } },
		modules: [{ type: "experience", isActive: true }],
		datas: {
			header: { prenom: "Ada", nom: "Lovelace", settings: { title: style(20) } },
			experience: {
				title: "Expérience",
				settings: { title: style(14) },
				content: [{ content: { title: "Dev secret", company: "ACME" } }],
			},
		},
		...over,
	} as unknown as CvFormValues;
}

describe("templateCache", () => {
	let store: Map<string, string>;

	beforeEach(() => {
		store = installStorage();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("rien en cache : load renvoie null", () => {
		expect(loadTemplateSnapshot("tpl-1")).toBeNull();
	});

	it("sauvegarde puis recharge layout, modules et réglages", () => {
		saveTemplateSnapshot("tpl-1", cv());

		const snap = loadTemplateSnapshot("tpl-1");

		expect(snap?.layoutGeneral).toEqual({ layout: { marge: "md" } });
		expect(snap?.modules).toEqual([{ type: "experience", isActive: true }]);
		expect(snap?.datasSettings.experience).toEqual({ settings: { title: style(14) } });
		expect(snap?.datasSettings.header).toEqual({ settings: { title: style(20) } });
	});

	it("ne conserve jamais le contenu du CV (RGPD : seulement la mise en forme)", () => {
		saveTemplateSnapshot("tpl-1", cv());

		const raw = store.get(KEY) as string;

		expect(raw).not.toContain("Dev secret");
		expect(raw).not.toContain("ACME");
		expect(raw).not.toContain("Ada");
		expect(raw).not.toContain("Lovelace");
		expect(raw).not.toContain("Mon CV");
	});

	it("ignore un identifiant de modèle vide", () => {
		saveTemplateSnapshot("", cv());

		expect(store.has(KEY)).toBe(false);
		expect(loadTemplateSnapshot("")).toBeNull();
	});

	it("conserve plusieurs modèles côte à côte", () => {
		saveTemplateSnapshot("tpl-1", cv({ layoutGeneral: { layout: { marge: "sm" } } }));
		saveTemplateSnapshot("tpl-2", cv({ layoutGeneral: { layout: { marge: "lg" } } }));

		expect(loadTemplateSnapshot("tpl-1")?.layoutGeneral).toEqual({ layout: { marge: "sm" } });
		expect(loadTemplateSnapshot("tpl-2")?.layoutGeneral).toEqual({ layout: { marge: "lg" } });
	});

	it("une nouvelle sauvegarde remplace la précédente du même modèle sans toucher aux autres", () => {
		saveTemplateSnapshot("tpl-1", cv({ layoutGeneral: { layout: { marge: "sm" } } }));
		saveTemplateSnapshot("tpl-2", cv({ layoutGeneral: { layout: { marge: "lg" } } }));

		saveTemplateSnapshot("tpl-1", cv({ layoutGeneral: { layout: { marge: "md" } } }));

		expect(loadTemplateSnapshot("tpl-1")?.layoutGeneral).toEqual({ layout: { marge: "md" } });
		expect(loadTemplateSnapshot("tpl-2")?.layoutGeneral).toEqual({ layout: { marge: "lg" } });
	});

	it("modèle inconnu : null, même si d'autres sont en cache", () => {
		saveTemplateSnapshot("tpl-1", cv());

		expect(loadTemplateSnapshot("tpl-9")).toBeNull();
	});

	it("clearTemplateCache vide tout le cache", () => {
		saveTemplateSnapshot("tpl-1", cv());
		saveTemplateSnapshot("tpl-2", cv());

		clearTemplateCache();

		expect(store.has(KEY)).toBe(false);
		expect(loadTemplateSnapshot("tpl-1")).toBeNull();
		expect(loadTemplateSnapshot("tpl-2")).toBeNull();
	});

	it("clearTemplateCache sans cache existant : sans erreur", () => {
		expect(() => clearTemplateCache()).not.toThrow();
	});

	describe("cache corrompu", () => {
		it("load renvoie null au lieu de planter", () => {
			store.set(KEY, "{pas du json");

			expect(loadTemplateSnapshot("tpl-1")).toBeNull();
		});

		it("une sauvegarde repart d'un cache propre et le répare", () => {
			store.set(KEY, "{pas du json");

			saveTemplateSnapshot("tpl-1", cv());

			expect(loadTemplateSnapshot("tpl-1")?.modules).toHaveLength(1);
		});
	});

	describe("extraction des réglages", () => {
		it("CV sans datas : aucun réglage", () => {
			saveTemplateSnapshot("tpl-1", cv({ datas: undefined }));

			expect(loadTemplateSnapshot("tpl-1")?.datasSettings).toEqual({});
		});

		it("ignore les sections sans settings ou avec settings vides", () => {
			saveTemplateSnapshot(
				"tpl-1",
				cv({
					datas: {
						experience: { content: [] },
						project: { settings: null, content: [] },
						education: { settings: undefined },
						description: { settings: { title: style(10) }, content: { description: "x" } },
					},
				}),
			);

			const settings = loadTemplateSnapshot("tpl-1")?.datasSettings;

			expect(Object.keys(settings ?? {})).toEqual(["description"]);
		});

		it("header : réglages conservés, identité écartée", () => {
			saveTemplateSnapshot("tpl-1", cv());

			const settings = loadTemplateSnapshot("tpl-1")?.datasSettings;

			expect(settings?.header).toEqual({ settings: { title: style(20) } });
		});

		it("header sans settings : absent du cache", () => {
			saveTemplateSnapshot("tpl-1", cv({ datas: { header: { prenom: "Ada" } } }));

			expect(loadTemplateSnapshot("tpl-1")?.datasSettings).toEqual({});
		});

		it.each([
			"description",
			"experience",
			"project",
			"volunteering",
			"formation",
			"certification",
			"prize",
			"expertise",
			"philosophy",
			"socialMedia",
			"passion",
			"language",
			"publication",
			"strength",
			"stat",
			"achievement",
			"education",
			"skillGroup",
			"competenceGroup",
			"tagGroup",
		])("section %s : ses réglages sont gardés", (key) => {
			saveTemplateSnapshot(
				"tpl-1",
				cv({ datas: { [key]: { settings: { title: style(11) }, content: "texte" } } }),
			);

			const settings = loadTemplateSnapshot("tpl-1")?.datasSettings as Record<string, unknown>;

			expect(settings[key]).toEqual({ settings: { title: style(11) } });
			expect(store.get(KEY)).not.toContain("texte");
		});

		it("section inconnue : ignorée", () => {
			saveTemplateSnapshot(
				"tpl-1",
				cv({ datas: { inconnue: { settings: { title: style(11) } } } }),
			);

			expect(loadTemplateSnapshot("tpl-1")?.datasSettings).toEqual({});
		});
	});

	it("layout et modules absents : champs omis après sérialisation, sans erreur", () => {
		saveTemplateSnapshot("tpl-1", cv({ layoutGeneral: undefined, modules: undefined }));

		const snap = loadTemplateSnapshot("tpl-1");

		expect(snap?.layoutGeneral).toBeUndefined();
		expect(snap?.modules).toBeUndefined();
		expect(snap?.datasSettings).toBeDefined();
	});
});
