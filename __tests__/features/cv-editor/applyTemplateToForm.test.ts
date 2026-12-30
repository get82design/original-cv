import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seedTemplates } from "../../../prisma/seedDatas/cv-template";
import {
	applyTemplateToForm,
	switchTemplate,
} from "../../../src/features/cv-editor/utils/applyTemplateToForm";
import type { CvFormValues } from "../../../src/services/schemas/cvSave.schema";
import { templateStructureSchema } from "../../../src/services/schemas/cvTemplate.schema";

type Model = Parameters<typeof applyTemplateToForm>[1];

// biome-ignore lint/suspicious/noExplicitAny: accès libre aux structures imbriquées des fixtures
type Loose = any;

const seed = seedTemplates[0]!;
const base = templateStructureSchema.parse(seed.structure);
const moduleOf = (type: string) => {
	const m = base.modules.find((x) => x.type === type);
	if (!m) throw new Error(`le template de seed doit contenir le module ${type}`);
	return m;
};

/** Modèle synthétique : layout/header/styles réels du seed, modules choisis. */
function model(
	id: string,
	types: string[],
	over: {
		layout?: Record<string, unknown>;
		isPremium?: boolean;
		capabilities?: unknown;
	} = {},
): Model {
	return {
		id,
		name: id,
		isPremium: over.isPremium ?? false,
		capabilities: over.capabilities ?? null,
		structure: {
			...base,
			layout: { ...base.layout, ...(over.layout ?? {}) },
			modules: types.map(moduleOf),
		},
		defaultStyles: seed.defaultStyles,
	} as unknown as Model;
}

const titleStyle = (mod: string) =>
	(moduleOf(mod).settings as { title: unknown }).title as Record<string, unknown>;

const customTitle = { sizeModel: "99px", weightModel: 900, colorSelect: "gray" };

function cv(over: Record<string, unknown> = {}): CvFormValues {
	return {
		templateId: "old",
		title: "Mon CV",
		photo: "/p.png",
		layoutGeneral: { layout: { marge: "lg" } },
		datas: {
			header: { prenom: "Ada", nom: "Lovelace", settings: { legacy: true } },
			experience: {
				title: "Mon parcours",
				content: [{ clientKey: "e1", content: { title: "Dev", company: "ACME" } }],
				settings: { title: customTitle, extra: 1 },
			},
		},
		modules: [{ type: "experience", isActive: true, settings: { legacy: true } }],
		...over,
	} as unknown as CvFormValues;
}

const datasOf = (f: CvFormValues) => f.datas as Record<string, Loose>;
const firstModule = (f: CvFormValues): Loose => {
	const first = f.modules?.[0];
	if (!first) throw new Error("le CV doit avoir au moins un module");
	return first;
};

describe("applyTemplateToForm", () => {
	const m = model("tpl-new", ["experience", "description"]);

	it("applique l'identifiant, le layout et les styles par défaut du modèle", () => {
		const out = applyTemplateToForm(cv(), m);

		expect(out.templateId).toBe("tpl-new");
		expect((out.layoutGeneral as Loose).layout).toEqual(base.layout);
		expect((out.layoutGeneral as Loose).defaultStyles).toBeDefined();
		expect(Object.keys(out.layoutGeneral as object).sort()).toEqual(["defaultStyles", "layout"]);
	});

	it("conserve les champs du CV hors template (titre, photo)", () => {
		const out = applyTemplateToForm(cv(), m);

		expect(out.title).toBe("Mon CV");
		expect(out.photo).toBe("/p.png");
	});

	it("n'écrase pas le CV reçu (aucune mutation)", () => {
		const input = cv();
		const snapshot = JSON.stringify(input);

		applyTemplateToForm(input, m, { resetSectionStyles: true, updateModules: true });

		expect(JSON.stringify(input)).toBe(snapshot);
	});

	it("header : réglages du modèle, identité conservée", () => {
		const out = applyTemplateToForm(cv(), m);

		expect(datasOf(out).header.settings).toEqual(base.header.settings);
		expect(datasOf(out).header).toMatchObject({ prenom: "Ada", nom: "Lovelace" });
	});

	it("rejette un modèle dont la structure est invalide", () => {
		expect(() =>
			applyTemplateToForm(cv(), { ...m, structure: { modules: [] } } as unknown as Model),
		).toThrow();
	});

	it("rejette un modèle dont les styles par défaut sont invalides", () => {
		expect(() => applyTemplateToForm(cv(), { ...m, defaultStyles: null } as never)).toThrow();
	});

	describe("sections", () => {
		it("section du CV et du modèle : titre, contenu et réglages conservés", () => {
			const out = applyTemplateToForm(cv(), m);

			expect(datasOf(out).experience).toEqual({
				title: "Mon parcours",
				content: [{ clientKey: "e1", content: { title: "Dev", company: "ACME" } }],
				settings: { title: customTitle, extra: 1 },
			});
		});

		it("resetSectionStyles : le style du titre revient au modèle, le reste est gardé", () => {
			const out = applyTemplateToForm(cv(), m, { resetSectionStyles: true });

			expect(datasOf(out).experience.settings).toEqual({
				title: titleStyle("experience"),
				extra: 1,
			});
			expect(datasOf(out).experience.title).toBe("Mon parcours");
			expect(datasOf(out).experience.content).toHaveLength(1);
		});

		it("section seulement dans le modèle : créée vide avec les valeurs du modèle", () => {
			const out = applyTemplateToForm(cv({ datas: { header: {} } }), m);

			expect(datasOf(out).experience).toEqual({
				title: moduleOf("experience").title,
				content: [],
				settings: { title: titleStyle("experience") },
			});
		});

		it("section seulement dans le CV : conservée telle quelle sans réinitialisation", () => {
			const out = applyTemplateToForm(
				cv({
					datas: {
						header: {},
						project: { title: "Mes projets", content: [{ clientKey: "p" }], settings: { a: 1 } },
					},
				}),
				m,
			);

			expect(datasOf(out).project).toEqual({
				title: "Mes projets",
				content: [{ clientKey: "p" }],
				settings: { a: 1 },
			});
		});

		it("section absente des deux côtés : non créée", () => {
			const out = applyTemplateToForm(cv({ datas: { header: {} } }), m);

			expect(datasOf(out).education).toBeUndefined();
			expect(datasOf(out).project).toBeUndefined();
			expect(Object.keys(datasOf(out)).sort()).toEqual(["description", "experience", "header"]);
		});

		it("description : contenu vide par défaut, réglages titre + contenu du modèle", () => {
			const out = applyTemplateToForm(cv({ datas: { header: {} } }), m);
			const mod = moduleOf("description") as Loose;

			expect(datasOf(out).description).toEqual({
				title: mod.title,
				content: { description: "" },
				settings: { title: mod.settings.title, content: mod.settings.content.description },
			});
		});

		it("description du CV conservée, réglages remplacés seulement avec resetSectionStyles", () => {
			const current = cv({
				datas: {
					header: {},
					description: {
						title: "Profil",
						content: { description: "Bonjour" },
						settings: { title: customTitle, content: customTitle, keep: true },
					},
				},
			});
			const mod = moduleOf("description") as Loose;

			const kept = applyTemplateToForm(current, m);
			const reset = applyTemplateToForm(current, m, { resetSectionStyles: true });

			expect(datasOf(kept).description.content).toEqual({ description: "Bonjour" });
			expect(datasOf(kept).description.settings.content).toEqual(customTitle);
			expect(datasOf(reset).description.content).toEqual({ description: "Bonjour" });
			expect(datasOf(reset).description.settings).toEqual({
				title: mod.settings.title,
				content: mod.settings.content.description,
				keep: true,
			});
		});

		it("philosophie : citation et auteur vides par défaut, réglages du modèle", () => {
			const out = applyTemplateToForm(cv({ datas: { header: {} } }), model("t", ["philosophy"]));
			const mod = moduleOf("philosophy") as Loose;

			expect(datasOf(out).philosophy).toEqual({
				title: mod.title,
				content: { citation: "", author: "" },
				settings: { title: mod.settings.title, content: mod.settings.content },
			});
		});

		it("philosophie du CV conservée", () => {
			const out = applyTemplateToForm(
				cv({
					datas: {
						header: {},
						philosophy: {
							title: "Citation",
							content: { citation: "Carpe diem", author: "Horace" },
							settings: { x: 1 },
						},
					},
				}),
				model("t", ["philosophy"]),
				{ resetSectionStyles: true },
			);

			expect(datasOf(out).philosophy.content).toEqual({ citation: "Carpe diem", author: "Horace" });
			expect(datasOf(out).philosophy.settings.x).toBe(1);
		});

		it.each([
			["education", "education"],
			["skill", "skillGroup"],
			["language", "language"],
			["project", "project"],
			["socialMedia", "socialMedia"],
			["strength", "strength"],
			["stat", "stat"],
			["formation", "formation"],
			["certification", "certification"],
			["prize", "prize"],
			["passion", "passion"],
			["expertise", "expertise"],
			["volunteering", "volunteering"],
			["publication", "publication"],
			["achievement", "achievement"],
			["competence", "competenceGroup"],
		])("module %s → section %s créée avec titre et réglages du modèle", (type, key) => {
			const out = applyTemplateToForm(cv({ datas: { header: {} } }), model("t", [type]));

			expect(datasOf(out)[key]).toEqual({
				title: moduleOf(type).title,
				content: [],
				settings: { title: titleStyle(type) },
			});
		});

		it.each([
			["education", "education"],
			["skill", "skillGroup"],
			["language", "language"],
			["project", "project"],
			["socialMedia", "socialMedia"],
			["strength", "strength"],
			["stat", "stat"],
			["formation", "formation"],
			["certification", "certification"],
			["prize", "prize"],
			["passion", "passion"],
			["expertise", "expertise"],
			["volunteering", "volunteering"],
			["publication", "publication"],
			["achievement", "achievement"],
			["competence", "competenceGroup"],
		])("section %s du CV : contenu conservé, style remis au modèle avec reset", (type, key) => {
			const current = cv({
				datas: {
					header: {},
					[key]: {
						title: "Perso",
						content: [{ clientKey: "k" }],
						settings: { title: customTitle, extra: 1 },
					},
				},
			});

			const out = applyTemplateToForm(current, model("t", [type]), { resetSectionStyles: true });

			expect(datasOf(out)[key]).toEqual({
				title: "Perso",
				content: [{ clientKey: "k" }],
				settings: { title: titleStyle(type), extra: 1 },
			});
		});
	});

	describe("groupes de tags", () => {
		const mod = moduleOf("tag") as Loose;
		const fromModel = mod.settings.content;
		const group = (settings?: unknown) => ({
			clientKey: "g1",
			content: { title: "Outils", tags: [{ clientKey: "t1" }], ...(settings ? { settings } : {}) },
		});
		const withTagGroup = (g: unknown) =>
			cv({ datas: { header: {}, tagGroup: { title: "Tags", content: [g], settings: {} } } });
		const modelTag = model("t", ["tag"]);
		const modelFields = {
			groupTitle: fromModel.groupTitle,
			tags: fromModel.tags,
			withGroupTitle: fromModel.withGroupTitle,
			design: fromModel.design,
		};

		it("section absente du CV : vide, réglages du titre du modèle", () => {
			const out = applyTemplateToForm(cv({ datas: { header: {} } }), modelTag);

			expect(datasOf(out).tagGroup).toEqual({
				title: mod.title,
				content: [],
				settings: { title: mod.settings.title },
			});
		});

		it("groupe avec réglages : conservés sans réinitialisation", () => {
			const mine = { groupTitle: "x", tags: "y", withGroupTitle: false, design: "border" };

			const out = applyTemplateToForm(withTagGroup(group(mine)), modelTag);

			expect(datasOf(out).tagGroup.content[0].content.settings).toEqual(mine);
		});

		it("groupe sans réglages : reçoit ceux du modèle", () => {
			const out = applyTemplateToForm(withTagGroup(group()), modelTag);

			expect(datasOf(out).tagGroup.content[0].content.settings).toEqual(modelFields);
		});

		it("resetSectionStyles : les réglages du groupe reviennent au modèle, contenu gardé", () => {
			const mine = { groupTitle: "x", tags: "y", withGroupTitle: false, design: "border" };

			const out = applyTemplateToForm(withTagGroup(group(mine)), modelTag, {
				resetSectionStyles: true,
			});

			const g = datasOf(out).tagGroup.content[0];
			expect(g.content.settings).toEqual(modelFields);
			expect(g.content.title).toBe("Outils");
			expect(g.content.tags).toEqual([{ clientKey: "t1" }]);
			expect(g.clientKey).toBe("g1");
		});

		it("réglages du titre de la section remis au modèle avec reset", () => {
			const out = applyTemplateToForm(withTagGroup(group()), modelTag, {
				resetSectionStyles: true,
			});

			expect(datasOf(out).tagGroup.settings).toEqual({ title: mod.settings.title });
		});
	});

	describe("modules", () => {
		it("sans updateModules : conserve les modules du CV, avec les réglages du modèle", () => {
			const out = applyTemplateToForm(cv(), m);

			expect(out.modules).toHaveLength(1);
			expect(out.modules?.[0]).toMatchObject({ type: "experience", isActive: true });
			expect(firstModule(out).settings).toEqual(moduleOf("experience").settings);
		});

		it("sans updateModules : un module absent du modèle garde ses réglages", () => {
			const out = applyTemplateToForm(
				cv({ modules: [{ type: "project", isActive: true, settings: { keep: true } }] }),
				m,
			);

			expect(firstModule(out).settings).toEqual({ keep: true });
		});

		it("sans updateModules ni modules : modules indéfinis", () => {
			const out = applyTemplateToForm(cv({ modules: undefined }), m);

			expect(out.modules).toBeUndefined();
		});

		it("updateModules : remplace par ceux du modèle, colonne 0 par défaut", () => {
			const out = applyTemplateToForm(cv(), m, { updateModules: true });

			expect(out.modules?.map((x) => x.type)).toEqual(["experience", "description"]);
			for (const mod of out.modules ?? []) {
				expect(typeof (mod as Loose).column).toBe("number");
			}
		});

		it("updateModules : conserve la colonne définie par le modèle", () => {
			const two = {
				...m,
				structure: {
					...(m.structure as object),
					modules: [{ ...moduleOf("experience"), column: 1 }],
				},
			} as unknown as Model;

			const out = applyTemplateToForm(cv(), two, { updateModules: true });

			expect(firstModule(out).column).toBe(1);
		});
	});
});

describe("switchTemplate", () => {
	const KEY = "original-cv:template-cache";
	let store: Map<string, string>;

	beforeEach(() => {
		store = new Map();
		vi.stubGlobal("localStorage", {
			getItem: (k: string) => store.get(k) ?? null,
			setItem: (k: string, v: string) => {
				store.set(k, v);
			},
			removeItem: (k: string) => {
				store.delete(k);
			},
		});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	const all = ["experience", "description", "education"];
	const cache = () => JSON.parse(store.get(KEY) ?? "{}") as Record<string, Loose>;
	const target = model("tpl-b", all, { layout: { marge: "sm" } });

	it("applique le nouveau modèle avec réinitialisation des styles et modules du modèle", () => {
		const out = switchTemplate(cv(), target);

		expect(out.templateId).toBe("tpl-b");
		expect(datasOf(out).experience.settings).toEqual({ title: titleStyle("experience"), extra: 1 });
		expect(out.modules?.map((x) => x.type)).toEqual(all);
		expect((out.layoutGeneral as Loose).layout.marge).toBe("sm");
	});

	it("updateModules=false : garde les modules du CV", () => {
		const out = switchTemplate(cv(), target, { updateModules: false });

		expect(out.modules?.map((x) => x.type)).toEqual(["experience"]);
	});

	it("conserve le contenu du CV", () => {
		const out = switchTemplate(cv(), target);

		expect(datasOf(out).experience.content).toEqual([
			{ clientKey: "e1", content: { title: "Dev", company: "ACME" } },
		]);
		expect(out.title).toBe("Mon CV");
	});

	it("sauvegarde la mise en forme de l'ancien modèle, sans son contenu", () => {
		switchTemplate(cv(), target);

		expect(Object.keys(cache())).toEqual(["old"]);
		expect(cache().old.layoutGeneral).toEqual({ layout: { marge: "lg" } });
		expect(store.get(KEY)).not.toContain("ACME");
		expect(store.get(KEY)).not.toContain("Ada");
	});

	it("ne sauvegarde rien quand le modèle ne change pas", () => {
		switchTemplate(cv({ templateId: "tpl-b" }), target);

		expect(store.has(KEY)).toBe(false);
	});

	it("ne sauvegarde rien quand le CV n'a pas encore de modèle", () => {
		switchTemplate(cv({ templateId: undefined }), target);
		switchTemplate(cv({ templateId: "" }), target);

		expect(store.has(KEY)).toBe(false);
	});

	it("n'écrase pas le CV reçu (aucune mutation)", () => {
		const input = cv();
		const snapshot = JSON.stringify(input);

		switchTemplate(input, target);

		expect(JSON.stringify(input)).toBe(snapshot);
	});

	describe("restauration du cache du nouveau modèle", () => {
		it("revenir sur un modèle retrouve sa mise en forme (aller-retour)", () => {
			const custom = cv({ layoutGeneral: { layout: { marge: "lg", custom: "A" } } });
			const onB = switchTemplate(custom, target);
			expect((onB.layoutGeneral as Loose).layout.custom).toBeUndefined();

			const backOnA = switchTemplate(onB, model("old", all));

			expect((backOnA.layoutGeneral as Loose).layout).toEqual({ marge: "lg", custom: "A" });
			expect(backOnA.templateId).toBe("old");
		});

		it("restaure aussi les modules et les réglages de section en gardant le contenu", () => {
			const custom = cv({
				modules: [{ type: "experience", isActive: false, column: 1 }],
				datas: {
					header: { prenom: "Ada" },
					experience: {
						title: "Parcours A",
						content: [{ clientKey: "e1" }],
						settings: { title: customTitle },
					},
				},
			});
			const onB = switchTemplate(custom, target);
			// l'utilisateur modifie son contenu sur B
			const edited = {
				...onB,
				datas: {
					...onB.datas,
					experience: { ...datasOf(onB).experience, content: [{ clientKey: "nouveau" }] },
				},
			} as CvFormValues;

			const backOnA = switchTemplate(edited, model("old", all));

			expect(backOnA.modules).toEqual([{ type: "experience", isActive: false, column: 1 }]);
			expect(datasOf(backOnA).experience.settings).toEqual({ title: customTitle });
			expect(datasOf(backOnA).experience.content).toEqual([{ clientKey: "nouveau" }]);
		});

		it("n'ajoute pas de section depuis le cache si le CV ne l'a pas", () => {
			const withEdu = cv({
				datas: {
					header: {},
					experience: { title: "t", content: [], settings: { title: customTitle } },
					education: { title: "e", content: [], settings: { title: customTitle } },
				},
			});
			store.set(
				KEY,
				JSON.stringify({
					"tpl-b": {
						layoutGeneral: { layout: { marge: "md" } },
						modules: [],
						datasSettings: {
							project: { settings: { title: customTitle } },
							education: { settings: { title: customTitle } },
						},
					},
				}),
			);

			const out = switchTemplate(withEdu, target);

			expect(datasOf(out).project).toBeUndefined();
			expect(datasOf(out).education.settings).toEqual({ title: customTitle });
		});

		it("ignore les entrées de cache sans réglages", () => {
			store.set(
				KEY,
				JSON.stringify({
					"tpl-b": {
						layoutGeneral: { layout: { marge: "md" } },
						modules: [],
						datasSettings: { experience: { settings: null }, education: {} },
					},
				}),
			);

			const out = switchTemplate(cv(), target);

			expect(datasOf(out).experience.settings).toEqual({
				title: titleStyle("experience"),
				extra: 1,
			});
		});

		it("cache sans layout ni modules : garde ceux du nouveau modèle", () => {
			store.set(KEY, JSON.stringify({ "tpl-b": { datasSettings: {} } }));

			const out = switchTemplate(cv(), target);

			expect((out.layoutGeneral as Loose).layout.marge).toBe("sm");
			expect(out.modules?.map((x) => x.type)).toEqual(all);
		});

		it("cache corrompu : ignoré, le modèle est appliqué normalement", () => {
			store.set(KEY, "{pas du json");

			const out = switchTemplate(cv(), target);

			expect(out.templateId).toBe("tpl-b");
			expect((out.layoutGeneral as Loose).layout.marge).toBe("sm");
		});
	});

	describe("options premium", () => {
		// `switchTemplate` remplace le layout par celui du nouveau modèle : une option premium ne
		// peut donc revenir que du cache de ce modèle, et c'est ce chemin qu'il faut filtrer.
		const typographyOf = (f: CvFormValues) => (f.layoutGeneral as Loose).layout?.typography ?? {};
		const cacheTypography = (id: string, typography: Record<string, unknown>) =>
			store.set(
				KEY,
				JSON.stringify({
					[id]: {
						layoutGeneral: { layout: { marge: "md", typography } },
						modules: [],
						datasSettings: {},
					},
				}),
			);
		const fraunces = { secondaryFont: "fraunces", secondaryFontTargets: ["sectionTitle"] };

		it("le layout courant n'est pas reporté : la deuxième police du CV actuel disparaît", () => {
			const current = cv({
				layoutGeneral: { layout: { typography: { ...fraunces } } },
			});

			const out = switchTemplate(current, model("tpl-x", all, { isPremium: true }));

			expect(typographyOf(out).secondaryFont).toBeUndefined();
		});

		it("modèle gratuit : l'option restaurée depuis le cache est retirée avec ses cibles", () => {
			cacheTypography("free", fraunces);

			const out = switchTemplate(cv(), model("free", all));

			expect(typographyOf(out).secondaryFont).toBeUndefined();
			expect(typographyOf(out).secondaryFontTargets).toBeUndefined();
		});

		it("modèle premium sans restriction : option restaurée conservée", () => {
			cacheTypography("prem", fraunces);

			const out = switchTemplate(cv(), model("prem", all, { isPremium: true, capabilities: null }));

			expect(typographyOf(out)).toMatchObject(fraunces);
		});

		it("modèle premium qui autorise la police : conservée", () => {
			cacheTypography("prem", fraunces);

			const out = switchTemplate(
				cv(),
				model("prem", all, { isPremium: true, capabilities: ["secondaryFont"] }),
			);

			expect(typographyOf(out).secondaryFont).toBe("fraunces");
		});

		it("modèle premium restreint à une liste vide : retirée", () => {
			cacheTypography("prem", fraunces);

			const out = switchTemplate(cv(), model("prem", all, { isPremium: true, capabilities: [] }));

			expect(typographyOf(out).secondaryFont).toBeUndefined();
		});

		it("capabilities illisibles : retirée par défaut (on refuse)", () => {
			cacheTypography("prem", fraunces);

			const out = switchTemplate(
				cv(),
				model("prem", all, { isPremium: true, capabilities: "n'importe quoi" }),
			);

			expect(typographyOf(out).secondaryFont).toBeUndefined();
		});

		it("autres réglages typographiques restaurés et conservés", () => {
			cacheTypography("free", { ...fraunces, fontFamily: "lato" });

			const out = switchTemplate(cv(), model("free", all));

			expect(typographyOf(out).fontFamily).toBe("lato");
			expect(typographyOf(out).secondaryFont).toBeUndefined();
		});

		it("sans option premium : layout du modèle inchangé", () => {
			const out = switchTemplate(cv(), model("free", all, { layout: { marge: "md" } }));

			expect((out.layoutGeneral as Loose).layout.marge).toBe("md");
		});
	});
});

describe("switchTemplate : nom de la personne", () => {
	beforeEach(() => {
		vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} });
	});
	afterEach(() => vi.unstubAllGlobals());

	const withHeader = (id: string, sectionHeader: string) => {
		const m = model(id, ["experience"]) as Loose;
		const { defaultStyles } = m;
		return {
			...m,
			defaultStyles: {
				...defaultStyles,
				components: { ...defaultStyles.components, sectionHeader },
			},
		} as Model;
	};

	it("suit le nom d'un modèle à champ unique vers Prénom + Nom, puis au retour", () => {
		const oneField = withHeader("un-champ", "HeaderOne");
		const twoFields = withHeader("deux-champs", "HeaderThree");
		const start = switchTemplate(cv({ datas: { header: { title: "Camille Recette" } } }), oneField);

		const split = switchTemplate(start, twoFields);
		expect(datasOf(split).header).toMatchObject({ prenom: "Camille", nom: "Recette" });

		datasOf(split).header.nom = "Durand";
		const back = switchTemplate(split, oneField);
		expect(datasOf(back).header.title).toBe("Camille Durand");
	});
});
