import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";

import { ModelAndColorContext } from "../../../src/features/cv-editor/component/context/ModelAndColorContext";
import { ColumnFgProvider } from "../../../src/features/cv-editor/component/kit-dnd/shared/ColumnFgContext";
import {
	ColorForMiniCard,
	GetPrimaryColor,
	GetPrimaryColorApercu,
	useInputCvColor,
} from "../../../src/features/cv-editor/utils/utilsCv/color";
import {
	COL_CLASS,
	clampItemColumns,
	clampSkillGroupColumns,
	clampTagGroupColumns,
	columnWidthOf,
	competenceGroupColumns,
	SKILL_OPTIONS,
} from "../../../src/features/cv-editor/utils/utilsCv/cols";
import { useChangeTextFormat } from "../../../src/features/cv-editor/utils/utilsCv/font";
import {
	ChangePaddingDocument,
	ChangeSpaceDocument,
	ChangeSpaceDocumentApercu,
	GetAlignementHeader,
} from "../../../src/features/cv-editor/utils/utilsCv/marge";

type Color = { name: string; primary?: string };

/** Exécute un hook dans un vrai rendu (FormProvider + contextes) et renvoie sa valeur. */
function runHook<T>(
	hook: () => T,
	opts: {
		values?: Record<string, unknown>;
		colors?: Color[];
		columnFg?: "white" | "black" | null;
	} = {},
): T {
	let result: T | undefined;
	const Probe = () => {
		result = hook();
		return null;
	};
	const Form = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({ defaultValues: opts.values ?? {} });
		return createElement(FormProvider, { ...methods, children });
	};
	const Fg = ({ children }: { children: ReactNode }) =>
		createElement(ColumnFgProvider, { fg: opts.columnFg ?? null, ...{ children } });
	renderToStaticMarkup(
		createElement(
			ModelAndColorContext.Provider,
			{ value: { colors: (opts.colors ?? []) as never, modeles: [] } },
			createElement(Fg, null, createElement(Form, null, createElement(Probe))),
		),
	);
	return result as T;
}

const layout = (layoutOver: Record<string, unknown>) => ({
	layoutGeneral: { layout: layoutOver },
});
const primary = (p: Color | undefined) => ({
	layoutGeneral: { defaultStyles: { primaryColor: p } },
});

describe("cols", () => {
	it("COL_CLASS : une classe grid par nombre de colonnes", () => {
		expect(COL_CLASS).toEqual({
			1: "grid-cols-1",
			2: "grid-cols-2",
			3: "grid-cols-3",
			4: "grid-cols-4",
		});
	});

	it("columnWidthOf : largeur selon la mise en page et la colonne", () => {
		expect(columnWidthOf("OneColumnModel", 0)).toBe("full");
		expect(columnWidthOf(undefined, 0)).toBe("full");
		expect(columnWidthOf("TwoColumnSideBar", 0)).toBe("narrow");
		expect(columnWidthOf("TwoColumnSideBar", 1)).toBe("main");
		expect(columnWidthOf("TwoColumnCenter", 0)).toBe("half");
		expect(columnWidthOf("TwoColumnCenter", 1)).toBe("half");
	});

	it("ne propose jamais 4 skills par ligne", () => {
		for (const options of Object.values(SKILL_OPTIONS)) {
			expect(Object.values(options).flat()).not.toContain(4);
		}
	});

	it.each([
		["full", 1, 4, 3],
		["full", 2, 2, 1],
		["main", 1, 3, 2],
		["main", 1, 1, 1],
		["half", 1, 3, 1],
		["half", 3, 2, 1],
	] as const)("clampItemColumns %s : groupe %i, items %i → %i", (width, g, i, expected) => {
		expect(clampItemColumns(width, g, i)).toBe(expected);
	});

	it("clampItemColumns : valeur absente → 2 au plus", () => {
		expect(clampItemColumns("full", 1, undefined)).toBe(2);
		expect(clampItemColumns("half", 1, undefined)).toBe(1);
	});

	it("clampSkillGroupColumns : jamais au-dessus de ce que la largeur permet", () => {
		expect(clampSkillGroupColumns("full", 3)).toBe(3);
		expect(clampSkillGroupColumns("main", 3)).toBe(2);
		expect(clampSkillGroupColumns("half", 2)).toBe(1);
		expect(clampSkillGroupColumns("full", undefined)).toBe(1);
	});

	it("tags et compétences : 1 colonne de groupes quand c'est étroit", () => {
		expect(clampTagGroupColumns("main", 2)).toBe(2);
		expect(clampTagGroupColumns("half", 2)).toBe(1);
		expect(clampTagGroupColumns("narrow", 2)).toBe(1);
		expect(competenceGroupColumns("full")).toBe(2);
		expect(competenceGroupColumns("half")).toBe(1);
	});
});

describe("marge", () => {
	describe("ChangePaddingDocument (lit layoutGeneral.layout.marge)", () => {
		it.each([
			["sm", "p-8"],
			["md", "p-12"],
			["lg", "p-16"],
		])("marge %s → %s", (marge, cls) => {
			expect(runHook(ChangePaddingDocument, { values: layout({ marge }) })).toBe(cls);
		});

		it("marge absente ou inconnue → p-8 par défaut", () => {
			expect(runHook(ChangePaddingDocument)).toBe("p-8");
			expect(runHook(ChangePaddingDocument, { values: layout({ marge: "xl" }) })).toBe("p-8");
		});
	});

	describe("ChangeSpaceDocument (lit layoutGeneral.layout.space)", () => {
		it.each([
			["sm", "py-0"],
			["md", "py-1"],
			["lg", "py-2"],
		])("espacement %s → %s", (space, cls) => {
			expect(runHook(ChangeSpaceDocument, { values: layout({ space }) })).toBe(cls);
		});

		it("espacement absent ou inconnu → py-1 par défaut", () => {
			expect(runHook(ChangeSpaceDocument)).toBe("py-1");
			expect(runHook(ChangeSpaceDocument, { values: layout({ space: "xl" }) })).toBe("py-1");
		});
	});

	describe("ChangeSpaceDocumentApercu", () => {
		it.each([
			["sm", "py-0"],
			["md", "py-1"],
			["lg", "py-2"],
		] as const)("%s → %s", (space, cls) => {
			expect(ChangeSpaceDocumentApercu(space)).toBe(cls);
		});

		it("valeur inconnue → py-1", () => {
			expect(ChangeSpaceDocumentApercu("xl" as never)).toBe("py-1");
		});

		it("même table que la version formulaire", () => {
			for (const space of ["sm", "md", "lg"] as const) {
				expect(ChangeSpaceDocumentApercu(space)).toBe(
					runHook(ChangeSpaceDocument, { values: layout({ space }) }),
				);
			}
		});
	});

	describe("GetAlignementHeader", () => {
		it("center → justify-center", () => {
			expect(GetAlignementHeader("center")).toBe("justify-center");
		});
		it("right → justify-end", () => {
			expect(GetAlignementHeader("right")).toBe("justify-end");
		});
		it("left et valeur inconnue → justify-start", () => {
			expect(GetAlignementHeader("left")).toBe("justify-start");
			expect(GetAlignementHeader(undefined as never)).toBe("justify-start");
		});
	});
});

describe("color", () => {
	const palette: Color[] = [
		{ name: "taupe", primary: "-600" },
		{ name: "sky", primary: "-500" },
		{ name: "plain" },
	];

	describe("GetPrimaryColorApercu", () => {
		it("concatène nom et teinte", () => {
			expect(GetPrimaryColorApercu({ name: "taupe", primary: "-600" } as never)).toBe("taupe-600");
		});
	});

	describe("GetPrimaryColor", () => {
		it("couleur principale du formulaire : nom + teinte", () => {
			expect(
				runHook(GetPrimaryColor, { values: primary({ name: "taupe", primary: "-600" }) }),
			).toBe("taupe-600");
		});

		it("sans teinte : le nom seul (pas de « undefined »)", () => {
			expect(runHook(GetPrimaryColor, { values: primary({ name: "black" }) })).toBe("black");
		});

		it("aucune couleur principale : chaîne vide", () => {
			expect(runHook(GetPrimaryColor)).toBe("");
			expect(runHook(GetPrimaryColor, { values: primary(undefined) })).toBe("");
		});
	});

	describe("ColorForMiniCard", () => {
		it("aucune couleur principale : chaîne vide", () => {
			expect(runHook(ColorForMiniCard, { colors: palette })).toBe("");
		});

		it("couleur principale : nom + teinte", () => {
			expect(
				runHook(ColorForMiniCard, {
					values: primary({ name: "taupe", primary: "-600" }),
					colors: palette,
				}),
			).toBe("taupe-600");
		});

		it("noir : classe sombre dédiée", () => {
			expect(
				runHook(ColorForMiniCard, { values: primary({ name: "black" }), colors: palette }),
			).toBe("dark:white");
		});
	});

	describe("useInputCvColor", () => {
		const withPrimary = primary({ name: "taupe", primary: "-600" });

		it("« primaryColor » → couleur principale du CV", () => {
			expect(runHook(() => useInputCvColor("primaryColor"), { values: withPrimary })).toBe(
				"taupe-600",
			);
		});

		it("« primaryColor » sans teinte → nom seul ; sans couleur → vide", () => {
			expect(
				runHook(() => useInputCvColor("primaryColor"), { values: primary({ name: "sky" }) }),
			).toBe("sky");
			expect(runHook(() => useInputCvColor("primaryColor"))).toBe("");
		});

		it("l'accent n'est jamais écrasé par la couleur de colonne", () => {
			expect(
				runHook(() => useInputCvColor("primaryColor"), { values: withPrimary, columnFg: "white" }),
			).toBe("taupe-600");
		});

		it("hors colonne thématisée : black, white, gray (→ gray-700)", () => {
			expect(runHook(() => useInputCvColor("black"))).toBe("black");
			expect(runHook(() => useInputCvColor("white"))).toBe("white");
			expect(runHook(() => useInputCvColor("gray"))).toBe("gray-700");
		});

		it.each(["black", "gray", "white"])(
			"colonne thématisée blanche : %s suit la couleur de la colonne",
			(textColor) => {
				expect(runHook(() => useInputCvColor(textColor), { columnFg: "white" })).toBe("white");
			},
		);

		it.each(["black", "gray", "white"])(
			"colonne thématisée noire : %s suit la couleur de la colonne",
			(textColor) => {
				expect(runHook(() => useInputCvColor(textColor), { columnFg: "black" })).toBe("black");
			},
		);

		it("ignoreColumnFg : retombe sur la couleur demandée", () => {
			const get = (c: string) =>
				runHook(() => useInputCvColor(c, { ignoreColumnFg: true }), { columnFg: "white" });

			expect(get("black")).toBe("black");
			expect(get("gray")).toBe("gray-700");
			expect(get("white")).toBe("white");
		});

		it("couleur nommée du catalogue : nom + teinte, sans teinte → nom", () => {
			expect(runHook(() => useInputCvColor("sky"), { colors: palette })).toBe("sky-500");
			expect(runHook(() => useInputCvColor("plain"), { colors: palette })).toBe("plain");
		});

		it("couleur nommée : la couleur de colonne ne s'applique pas", () => {
			expect(runHook(() => useInputCvColor("sky"), { colors: palette, columnFg: "white" })).toBe(
				"sky-500",
			);
		});

		it("couleur inconnue : chaîne vide", () => {
			expect(runHook(() => useInputCvColor("fuchsia"), { colors: palette })).toBe("");
			expect(runHook(() => useInputCvColor("sky"))).toBe("");
		});
	});
});

describe("useChangeTextFormat", () => {
	const model = (over: Record<string, unknown> = {}) =>
		({
			sizeModel: "12px",
			weightModel: 400,
			sizeSelect: "md",
			weightSelect: "md",
			...over,
		}) as never;
	const fmt = (m: unknown, changeSize: "1px" | "2px" | "4px" = "2px") =>
		useChangeTextFormat({ model: m as never, changeSize });

	describe("getSize", () => {
		it.each([
			["xs", "calc(12px - 2 * 2px)"],
			["sm", "calc(12px - 2px)"],
			["md", "12px"],
			["lg", "calc(12px + 2px)"],
			["xl", "calc(12px + 2 * 2px)"],
		])("taille %s", (sizeSelect, expected) => {
			expect(fmt(model({ sizeSelect })).getSize()).toBe(expected);
		});

		it("utilise le pas demandé (1px, 2px, 4px)", () => {
			expect(fmt(model({ sizeSelect: "lg" }), "1px").getSize()).toBe("calc(12px + 1px)");
			expect(fmt(model({ sizeSelect: "lg" }), "4px").getSize()).toBe("calc(12px + 4px)");
			expect(fmt(model({ sizeSelect: "xs" }), "4px").getSize()).toBe("calc(12px - 2 * 4px)");
		});

		it("sizeSelect absent ou inconnu : taille du modèle inchangée", () => {
			expect(fmt(model({ sizeSelect: undefined })).getSize()).toBe("12px");
			expect(fmt(model({ sizeSelect: "xxl" })).getSize()).toBe("12px");
		});

		it("modèle absent : undefined, sans erreur", () => {
			expect(fmt(undefined).getSize()).toBeUndefined();
		});

		it("appels répétés : même résultat", () => {
			const f = fmt(model({ sizeSelect: "lg" }));

			expect(f.getSize()).toBe(f.getSize());
		});
	});

	describe("getWeight", () => {
		it.each([
			["xs", 200],
			["sm", 300],
			["md", 400],
			["lg", 500],
			["xl", 600],
		])("graisse %s", (weightSelect, expected) => {
			expect(fmt(model({ weightSelect })).getWeight()).toBe(expected);
		});

		it("partir d'une autre graisse de base", () => {
			expect(fmt(model({ weightModel: 700, weightSelect: "sm" })).getWeight()).toBe(600);
			expect(fmt(model({ weightModel: 700, weightSelect: "xl" })).getWeight()).toBe(900);
		});

		it("weightSelect absent ou inconnu : graisse du modèle inchangée", () => {
			expect(fmt(model({ weightSelect: undefined })).getWeight()).toBe(400);
			expect(fmt(model({ weightSelect: "xxl" })).getWeight()).toBe(400);
		});

		it("modèle absent : undefined, sans erreur", () => {
			expect(fmt(undefined).getWeight()).toBeUndefined();
		});
	});

	it("taille et graisse sont indépendantes", () => {
		const f = fmt(model({ sizeSelect: "xl", weightSelect: "xs" }));

		expect(f.getSize()).toBe("calc(12px + 2 * 2px)");
		expect(f.getWeight()).toBe(200);
	});
});
