import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { CreateCvProvider } from "@/features/cv-editor/component/context/CreateCvContext";
import { ModelAndColorContext } from "@/features/cv-editor/component/context/ModelAndColorContext";
import {
	HEADER_SPLIT_SIX_NAME_GAP_PX,
	HEADER_SPLIT_SIX_STRIPE_BLEED_PX,
	HEADER_SPLIT_SIX_STRIPE_HEIGHT_PX,
	HeaderSplitSixMainContainer,
	HeaderSplitSixSidebarContainer,
	headerSplitSixStripeToken,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitSixContainer";
import { HeaderSplitSixMain } from "@/features/cv-editor/component/template/components/headers/HeaderSplitSix";
import { resolveHeaderEntry } from "@/features/cv-editor/component/template/register/header/HeaderRegister";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";

const el = (text: string) => createElement("i", null, text);
const SIDEBAR = { bgColor: "primaryColor", shadeBgColor: "-200", fg: "black" } as const;
const layoutOf = (withPhoto: boolean, sidebarTheme: unknown = SIDEBAR) =>
	({ space: "sm", withPhoto, sidebarTheme }) as unknown as TemplateLayout;

const withForm = (node: ReactNode, values: FieldValues = {}) => {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				layoutGeneral: { defaultStyles: { primaryColor: { name: "blue", primary: "-900" } } },
				...values,
			},
		});
		return createElement(FormProvider, { ...methods, children });
	};
	return renderToStaticMarkup(createElement(Wrapper, null, node));
};

const renderMain = (withPhoto = true, sidebarTheme: unknown = SIDEBAR) =>
	withForm(
		createElement(HeaderSplitSixMainContainer, {
			modelGeneral: layoutOf(withPhoto, sidebarTheme),
			photo: el("PHOTO"),
			firstNameCompo: el("PRENOM"),
			lastNameCompo: el("NOMFAMILLE"),
			subTitleCompo: el("INTITULE"),
		}),
	);

describe("HeaderSplitSix — registre", () => {
	it("split avec Sidebar et Main propres, distincts des autres headers split", () => {
		const entry = resolveHeaderEntry("HeaderSplitSix");
		expect(entry.kind).toBe("split");
		const one = resolveHeaderEntry("HeaderSplitOne");
		if (entry.kind === "split" && one.kind === "split") {
			expect(entry.Sidebar).not.toBe(one.Sidebar);
			expect(entry.Main).not.toBe(one.Main);
		}
	});
});

describe("HeaderSplitSixSidebarContainer", () => {
	const html = withForm(
		createElement(HeaderSplitSixSidebarContainer, {
			modelGeneral: layoutOf(true),
			phoneCompo: el("TEL"),
			emailCompo: el("EMAIL"),
			locationCompo: el("LIEU"),
			drivingLicenseCompo: el("PERMIS"),
		}),
	);

	it("coordonnées seulement, dans l'ordre téléphone, e-mail, lieu, permis (pas de photo)", () => {
		const order = ["TEL", "EMAIL", "LIEU", "PERMIS"].map((s) => html.indexOf(s));
		expect(order.every((i) => i >= 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
		expect(html).not.toContain("PHOTO");
	});
});

describe("HeaderSplitSixMainContainer", () => {
	it("prénom, nom puis intitulé, dans cet ordre", () => {
		const html = renderMain();
		const order = ["PRENOM", "NOMFAMILLE", "INTITULE"].map((s) => html.indexOf(s));
		expect(order.every((i) => i >= 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
	});

	it("le trait part du bord de la sidebar et s'étend jusqu'à la photo", () => {
		const html = renderMain();
		expect(html).toContain(`left:-${HEADER_SPLIT_SIX_STRIPE_BLEED_PX}px`);
		expect(html).toContain("right:0");
	});

	it("le trait est de la couleur du CV avec la nuance de la sidebar (blue-900 + -200 = blue-200)", () => {
		const html = renderMain();
		expect(html).toContain("background-color:var(--blue-200)");
		expect(html).not.toContain("color-mix");
	});

	it("le trait suit la nuance de la sidebar si elle change", () => {
		const html = renderMain(true, { bgColor: "primaryColor", shadeBgColor: "-300", fg: "black" });
		expect(html).toContain("background-color:var(--blue-300)");
	});

	it("sans sidebar teintée de la couleur du CV : couleur du CV telle quelle", () => {
		expect(renderMain(true, null)).toContain("background-color:var(--blue-900)");
	});

	it("le trait fait 17 px : 5 px de plus que les 12 px d'origine", () => {
		expect(HEADER_SPLIT_SIX_STRIPE_HEIGHT_PX).toBe(12 + 5);
		expect(renderMain()).toContain("height:17px");
	});

	it("le trait passe à moitié derrière le nom : posé avant lui dans le DOM, sans place réservée dessous", () => {
		const html = renderMain();
		expect(html.indexOf("background-color:var(--blue-200)")).toBeLessThan(
			html.indexOf("NOMFAMILLE"),
		);
		expect(html).toContain("bottom:14%");
		expect(html).not.toContain("padding-bottom:17px");
	});

	it("le nom de famille est rapproché du prénom (marge négative de 8 px)", () => {
		expect(HEADER_SPLIT_SIX_NAME_GAP_PX).toBe(-8);
		expect(renderMain()).toContain("margin-top:-8px");
	});

	it("le trait suit le nom de famille : il reste dans le même bloc que lui", () => {
		const html = renderMain();
		const block = html.slice(html.indexOf("margin-top:-8px"));
		expect(block.indexOf("background-color:var(--blue-200)")).toBeGreaterThan(-1);
		expect(block.indexOf("background-color:var(--blue-200)")).toBeLessThan(
			block.indexOf("NOMFAMILLE"),
		);
	});

	it("le trait déborde exactement de l'écart entre colonnes (gap-6 = 24 px)", () => {
		expect(HEADER_SPLIT_SIX_STRIPE_BLEED_PX).toBe(24);
	});

	it("photo à droite, sans cercle derrière", () => {
		const html = renderMain();
		expect(html.indexOf("PHOTO")).toBeGreaterThan(html.indexOf("INTITULE"));
		expect(html).not.toContain("rounded-full");
	});

	it("sans photo : pas de photo", () => {
		const html = renderMain(false);
		expect(html).not.toContain("PHOTO");
		expect(html).toContain("NOMFAMILLE");
	});

	it("l'intitulé est en capitales aérées", () => {
		const html = renderMain();
		expect(html).toContain("uppercase");
		expect(html).toContain("tracking-[0.2em]");
	});
});

describe("HeaderSplitSixMain — branchement des données", () => {
	it("prénom et nom viennent de leurs champs séparés du CV", () => {
		const html = withForm(
			createElement(
				ModelAndColorContext.Provider,
				{ value: { colors: [], modeles: [] } },
				createElement(CreateCvProvider, null, createElement(HeaderSplitSixMain)),
			),
			{
				photo: null,
				layoutGeneral: {
					layout: { withPhoto: true, space: "sm", stylePhoto: "circle" },
					defaultStyles: { primaryColor: { name: "blue", primary: "-900" } },
				},
				datas: {
					header: {
						prenom: "Victoria",
						nom: "Duransson",
						settings: {
							prenom: { sizeModel: "44px", weightModel: 400, colorSelect: "black" },
							nom: { sizeModel: "44px", weightModel: 800, colorSelect: "black" },
						},
					},
				},
			},
		);
		expect(html).toContain("Victoria");
		expect(html).toContain("Duransson");
		expect(html.indexOf("Victoria")).toBeLessThan(html.indexOf("Duransson"));
	});
});

describe("headerSplitSixStripeToken", () => {
	const sidebar = { bgColor: "primaryColor", shadeBgColor: "-200", fg: "black" } as const;

	it("sidebar teintée de la couleur du CV : même teinte, nuance de la sidebar", () => {
		expect(headerSplitSixStripeToken("blue-900", sidebar)).toBe("blue-200");
		expect(headerSplitSixStripeToken("teal-600", { ...sidebar, shadeBgColor: "-100" })).toBe(
			"teal-100",
		);
	});

	it("sidebar d'une autre couleur, sans nuance ou absente : couleur du CV telle quelle", () => {
		expect(headerSplitSixStripeToken("blue-900", { ...sidebar, bgColor: "gray" })).toBe("blue-900");
		expect(headerSplitSixStripeToken("blue-900", { bgColor: "primaryColor", fg: "black" })).toBe(
			"blue-900",
		);
		expect(headerSplitSixStripeToken("blue-900", undefined)).toBe("blue-900");
	});

	it("couleur du CV noire ou blanche : pas de nuance", () => {
		expect(headerSplitSixStripeToken("black", sidebar)).toBe("black");
		expect(headerSplitSixStripeToken("white", sidebar)).toBe("white");
	});
});
