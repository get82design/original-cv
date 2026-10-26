import { describe, expect, it } from "vitest";
import { PREMIUM_SEED_TEMPLATE_NAMES, seedTemplates } from "../../prisma/seedDatas/cv-template";
import { HEADER_SPLIT_FOUR_BAND_BLEED_PX } from "../../src/features/cv-editor/component/template/components/headers/content/HeaderSplitFourContainer";
import { createCvTemplateSchema } from "../../src/services/schemas/cvTemplate.schema";

describe("templates premium du seed", () => {
	it("Accra, Athens, Bogota, Lima, Nairobi, Quito, Rome, Santiago, Seville, Valencia et Venice sont premium et présents dans seedTemplates", () => {
		const names = seedTemplates.map((t) => t.name);
		expect([...PREMIUM_SEED_TEMPLATE_NAMES].sort()).toEqual([
			"Accra",
			"Athens",
			"Bogota",
			"Lima",
			"Nairobi",
			"Quito",
			"Rome",
			"Santiago",
			"Seville",
			"Valencia",
			"Venice",
		]);
		for (const name of PREMIUM_SEED_TEMPLATE_NAMES) expect(names).toContain(name);
	});

	it("Valencia : split three, header split cohérent", () => {
		const t = seedTemplates.find((x) => x.name === "Valencia");
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSplitThree");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(t?.structure.layout.headerPlacement).toBe("split");
	});

	it("Seville : sidebar three, header sidebar cohérent", () => {
		const t = seedTemplates.find((x) => x.name === "Seville");
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSidebarThree");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(t?.structure.layout.headerPlacement).toBe("sidebar");
		expect(t?.structure.layout.sidebarFooter).toBe(true);
	});

	it("Rome : split four, sidebar sombre, décors du pilote", () => {
		const t = seedTemplates.find((x) => x.name === "Rome");
		const layout = t?.structure.layout;
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSplitFour");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(layout?.headerPlacement).toBe("split");
		expect(layout?.sidebarTheme).toMatchObject({ bgColor: "gray", shadeBgColor: "-800" });
		// pas de sidebarFooter hérité : le bas de page est occupé par les décors
		expect(layout?.sidebarFooter).toBe(false);
		expect(layout?.decor).toEqual([
			expect.objectContaining({
				kind: "cornerTriangle",
				zone: "sidebar",
				pages: "first",
				anchor: "top-left",
				size: 270,
				growWithMargin: true,
			}),
			expect.objectContaining({
				kind: "cornerTriangle",
				zone: "page",
				pages: "all",
				anchor: "bottom-right",
			}),
			expect.objectContaining({
				kind: "columnRule",
				zone: "main",
				pages: "all",
				anchor: "left",
				offset: -12,
			}),
		]);
	});

	it("Rome : le décalage du trait de colonne correspond au débord du bandeau du header", () => {
		const t = seedTemplates.find((x) => x.name === "Rome");
		const rule = t?.structure.layout.decor?.find((d) => d.kind === "columnRule");
		expect(rule?.offset).toBe(-HEADER_SPLIT_FOUR_BAND_BLEED_PX);
	});

	it("les slugs et noms restent uniques", () => {
		const slugs = seedTemplates.map((t) => t.defaultStyles.slugTemplate);
		expect(new Set(slugs).size).toBe(slugs.length);
	});

	it("les nouveaux templates passent le schéma de création", () => {
		for (const name of PREMIUM_SEED_TEMPLATE_NAMES) {
			const t = seedTemplates.find((x) => x.name === name);
			expect(createCvTemplateSchema.safeParse(t).success).toBe(true);
		}
	});
});

describe("Athens (premium, photo en losange)", () => {
	const t = seedTemplates.find((x) => x.name === "Athens");
	const layout = t?.structure.layout;

	it("réutilise HeaderSplitOne en split, sidebar sombre", () => {
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSplitOne");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(layout?.headerPlacement).toBe("split");
		expect(layout?.sidebarTheme).toMatchObject({
			bgColor: "gray",
			shadeBgColor: "-900",
			fg: "white",
		});
	});

	it("photo en losange bordée de la couleur principale", () => {
		expect(layout?.stylePhoto).toBe("diamond");
		expect(layout?.photoBorder).toEqual({ color: "primaryColor", width: 4 });
	});

	it("décors : trait d'or le long de la sidebar et bandeau de pied, toutes pages", () => {
		expect(layout?.decor).toEqual([
			expect.objectContaining({
				kind: "columnRule",
				zone: "sidebar",
				anchor: "right",
				pages: "all",
			}),
			expect.objectContaining({
				kind: "footerBand",
				zone: "page",
				anchor: "bottom",
				pages: "all",
			}),
		]);
	});

	it("passe le schéma de création", () => {
		expect(createCvTemplateSchema.safeParse(t).success).toBe(true);
	});
});

describe("Rome — photo en bulle", () => {
	it("bulle à bordure blanche (modèle 1)", () => {
		const layout = seedTemplates.find((x) => x.name === "Rome")?.structure.layout;
		expect(layout?.stylePhoto).toBe("bubble");
		expect(layout?.photoBorder).toEqual({ color: "white", width: 4 });
	});
});

describe("Venice (premium, modèle 11)", () => {
	const t = seedTemplates.find((x) => x.name === "Venice");
	const layout = t?.structure.layout;

	it("HeaderTopOne en `top`, sidebar à droite, sans fond de colonne", () => {
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderTopOne");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(layout?.headerPlacement).toBe("top");
		expect(layout?.sidebarSide).toBe("right");
		expect(layout?.sidebarTheme).toBeUndefined();
		expect(layout?.decor).toEqual([]);
	});

	it("description dans le header : option active et module description inactif", () => {
		expect(layout?.descriptionInHeader).toBe(true);
		const description = t?.structure.modules.find((m) => m.type === "description");
		expect(description?.isActive).toBe(false);
	});

	it("sections : expériences et formations en grande colonne, compétences / langues / loisirs en étroite", () => {
		const mod = (type: string) => t?.structure.modules.find((m) => m.type === type);
		expect(mod("experience")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("education")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("tag")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("language")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("passion")).toMatchObject({ isActive: true, column: 0 });
	});

	it("passe le schéma de création", () => {
		expect(createCvTemplateSchema.safeParse(t).success).toBe(true);
	});
});

describe("Venice — couleur", () => {
	it("orange (titres de section et intitulé)", () => {
		const t = seedTemplates.find((x) => x.name === "Venice");
		expect(t?.defaultStyles.primaryColor).toEqual({ name: "orange", primary: "-600" });
	});
});

describe("Lima (premium, modèle 12)", () => {
	const t = seedTemplates.find((x) => x.name === "Lima");
	const layout = t?.structure.layout;

	it("HeaderTopOne en `top`, photo à droite, colonne étroite à droite, sans fond de colonne", () => {
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderTopOne");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(layout?.headerPlacement).toBe("top");
		expect(layout?.photoSide).toBe("right");
		expect(layout?.sidebarSide).toBe("right");
		expect(layout?.sidebarTheme).toBeUndefined();
		expect(layout?.descriptionInHeader).toBe(false);
	});

	it("bleu foncé ; titres de section en majuscules soulignés", () => {
		expect(t?.defaultStyles.primaryColor).toEqual({ name: "blue", primary: "-800" });
		expect(layout?.titleSection).toMatchObject({
			textTransform: "uppercase",
			withLigneDessous: true,
			lineWeight: "md",
		});
	});

	it("la même vague (wave-duo) dans deux coins opposés, haut-droit et bas-gauche, sur toutes les pages", () => {
		const wave = (anchor: string, size: number) =>
			expect.objectContaining({
				kind: "svgShape",
				shape: "wave-duo",
				zone: "page",
				pages: "all",
				anchor,
				color: "primaryColor",
				shade: "-100",
				size,
			});
		expect(layout?.decor).toEqual([wave("top-right", 420), wave("bottom-left", 420)]);
	});

	it("les deux vagues sont très claires (nuance -100) : le texte reste lisible par-dessus", () => {
		expect(layout?.decor?.every((d) => d.shade === "-100")).toBe(true);
	});

	it("profil, expérience et formation en grande colonne ; compétences, langues, centres d'intérêt en étroite", () => {
		const mod = (type: string) => t?.structure.modules.find((m) => m.type === type);
		expect(mod("description")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("experience")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("education")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("tag")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("language")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("passion")).toMatchObject({ isActive: true, column: 0 });
	});

	it("passe le schéma de création", () => {
		expect(createCvTemplateSchema.safeParse(t).success).toBe(true);
	});
});

describe("contactsStyle des templates à header HeaderTopOne", () => {
	const style = (name: string) =>
		seedTemplates.find((x) => x.name === name)?.structure.layout.contactsStyle;

	it("Lima : contacts sur deux lignes (titre au-dessus de la valeur)", () => {
		expect(style("Lima")).toBe("labeled");
	});

	it("Venice : contacts sur deux lignes comme Lima ; les autres templates restent sur une ligne", () => {
		expect(style("Venice")).toBe("labeled");
		expect(style("Berlin")).toBe("inline");
	});
});

describe("Quito (premium, modèle 6)", () => {
	const t = seedTemplates.find((x) => x.name === "Quito");
	const layout = t?.structure.layout;

	it("HeaderSplitSix en split sur TwoColumnSideBar, sidebar bleu clair à texte noir", () => {
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSplitSix");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(layout?.headerPlacement).toBe("split");
		expect(layout?.sidebarTheme).toEqual({
			bgColor: "primaryColor",
			shadeBgColor: "-200",
			fg: "black",
		});
		expect(t?.defaultStyles.primaryColor).toEqual({ name: "blue", primary: "-900" });
	});

	it("titres de section en capitales aérées, polices serif pour le nom et les titres", () => {
		expect(layout?.titleSection).toMatchObject({
			textTransform: "uppercase",
			letterSpacing: "wide",
		});
		expect(layout?.typography?.roles).toMatchObject({
			headerTitle: "playfair",
			headerSubTitle: "playfair",
			sectionTitle: "playfair",
		});
	});

	it("grande colonne : profil, formation, expériences ; sidebar : compétences, langues, intérêts", () => {
		const mod = (type: string) => t?.structure.modules.find((m) => m.type === type);
		expect(mod("description")).toMatchObject({ isActive: true, column: 1, order: 1 });
		expect(mod("education")).toMatchObject({ isActive: true, column: 1, order: 2 });
		expect(mod("experience")).toMatchObject({ isActive: true, column: 1, order: 3 });
		expect(mod("tag")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("language")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("passion")).toMatchObject({ isActive: true, column: 0 });
	});

	it("aucun décor : la valeur vient du header et des titres", () => {
		expect(layout?.decor).toEqual([]);
	});

	it("passe le schéma de création", () => {
		expect(createCvTemplateSchema.safeParse(t).success).toBe(true);
	});
});

describe("Accra (premium, modèle 2)", () => {
	const t = seedTemplates.find((x) => x.name === "Accra");
	const layout = t?.structure.layout;

	it("HeaderSplitSeven en split sur TwoColumnSideBar, sans fond de colonne (le fond est un décor)", () => {
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSplitSeven");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(layout?.headerPlacement).toBe("split");
		expect(layout?.sidebarTheme).toBeUndefined();
	});

	it("panneau beige en arche pour la sidebar, plus un fin trait vertical dans la grande colonne", () => {
		expect(layout?.decor).toEqual([
			expect.objectContaining({
				kind: "svgShape",
				shape: "arch-panel",
				zone: "sidebar",
				pages: "all",
				anchor: "top-left",
				color: "primaryColor",
				shade: "-200",
				size: 338,
			}),
			expect.objectContaining({
				kind: "columnRule",
				zone: "main",
				anchor: "left",
				size: 1,
				offset: -12,
			}),
		]);
	});

	it("la largeur du panneau est celle de la sidebar (3/8 de 940 px)", () => {
		const panel = layout?.decor?.find((d) => d.shape === "arch-panel");
		expect(panel?.size).toBe(338);
		expect(Math.round(3 * ((940 - 7 * 24) / 8) + 2 * 24)).toBe(338);
	});

	it("nom et titres de section en Poiret One, texte en Open Sans", () => {
		expect(layout?.typography?.fontFamily).toBe("openSans");
		expect(layout?.typography?.roles).toMatchObject({
			body: "openSans",
			headerTitle: "poiretOne",
			sectionTitle: "poiretOne",
		});
	});

	it("sidebar : langues, compétences en pastilles, loisirs ; grande colonne : parcours, certifications, atouts", () => {
		const mod = (type: string) => t?.structure.modules.find((m) => m.type === type);
		expect(mod("language")).toMatchObject({ isActive: true, column: 0, order: 1 });
		expect(mod("tag")).toMatchObject({ isActive: true, column: 0, order: 2 });
		expect(mod("passion")).toMatchObject({ isActive: true, column: 0, order: 3 });
		expect(mod("experience")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("education")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("certification")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("strength")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("description")?.isActive).toBe(false);
	});

	it("passe le schéma de création", () => {
		expect(createCvTemplateSchema.safeParse(t).success).toBe(true);
	});
});

describe("Bogota (premium, modèle 3)", () => {
	const t = seedTemplates.find((x) => x.name === "Bogota");
	const layout = t?.structure.layout;

	it("HeaderSplitEight en split sur TwoColumnSideBar, sidebar gris clair à texte noir", () => {
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSplitEight");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(layout?.headerPlacement).toBe("split");
		expect(layout?.sidebarTheme).toEqual({ bgColor: "gray", shadeBgColor: "-200", fg: "black" });
		expect(t?.defaultStyles.primaryColor).toEqual({ name: "black", primary: "" });
	});

	it("photo carrée arrondie à bordure blanche de 6 px", () => {
		expect(layout?.stylePhoto).toBe("rounded");
		expect(layout?.photoBorder).toEqual({ color: "white", width: 6 });
	});

	it("nom et titres en Raleway, texte en Open Sans ; aucun décor", () => {
		expect(layout?.typography?.fontFamily).toBe("openSans");
		expect(layout?.typography?.roles).toMatchObject({
			headerTitle: "raleway",
			sectionTitle: "raleway",
		});
		expect(layout?.decor).toEqual([]);
	});

	it("profil, expériences, formation en grande colonne ; langues (barres), compétences, intérêts en sidebar", () => {
		const mod = (type: string) => t?.structure.modules.find((m) => m.type === type);
		expect(mod("description")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("experience")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("education")).toMatchObject({ isActive: true, column: 1 });
		expect(mod("language")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("tag")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("passion")).toMatchObject({ isActive: true, column: 0 });
	});

	it("passe le schéma de création", () => {
		expect(createCvTemplateSchema.safeParse(t).success).toBe(true);
	});
});

describe("Santiago (premium, modèle 7)", () => {
	const t = seedTemplates.find((x) => x.name === "Santiago");
	const layout = t?.structure.layout;

	it("HeaderSplitNine en split sur TwoColumnSideBar, sidebar sombre à droite", () => {
		expect(t?.defaultStyles.components?.sectionHeader).toBe("HeaderSplitNine");
		expect(t?.defaultStyles.components?.pageLayout).toBe("TwoColumnSideBar");
		expect(layout?.headerPlacement).toBe("split");
		expect(layout?.sidebarSide).toBe("right");
		expect(layout?.sidebarTheme).toEqual({ bgColor: "gray", shadeBgColor: "-800", fg: "white" });
		expect(t?.defaultStyles.primaryColor).toEqual({ name: "orange", primary: "-500" });
	});

	it("photo ronde à anneau sombre", () => {
		expect(layout?.stylePhoto).toBe("circle");
		expect(layout?.photoBorder).toEqual({ color: "gray", shade: "-800", width: 12 });
	});

	it("titres de section en bandeaux de la couleur du CV, aérés, en capitales", () => {
		expect(layout?.titleSection).toMatchObject({
			textTransform: "uppercase",
			letterSpacing: "wide",
			bgColor: "primaryColor",
		});
	});

	it("bandeau de pied sur toute la largeur de la page (zone page), toutes pages", () => {
		expect(layout?.decor).toEqual([
			expect.objectContaining({
				kind: "footerBand",
				zone: "page",
				pages: "all",
				anchor: "bottom",
				color: "primaryColor",
				size: 22,
			}),
		]);
	});

	it("formation et expérience en grande colonne ; compétences (barres), atouts, réseaux en sidebar", () => {
		const mod = (type: string) => t?.structure.modules.find((m) => m.type === type);
		expect(mod("education")).toMatchObject({ isActive: true, column: 1, order: 1 });
		expect(mod("experience")).toMatchObject({ isActive: true, column: 1, order: 2 });
		expect(mod("language")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("tag")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("socialMedia")).toMatchObject({ isActive: true, column: 0 });
		expect(mod("description")?.isActive).toBe(false);
	});

	it("passe le schéma de création", () => {
		expect(createCvTemplateSchema.safeParse(t).success).toBe(true);
	});
});
