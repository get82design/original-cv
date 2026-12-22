import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { CreateCvProvider } from "@/features/cv-editor/component/context/CreateCvContext";
import { ModelAndColorContext } from "@/features/cv-editor/component/context/ModelAndColorContext";
import { SVG_SHAPE_CATALOG } from "@/features/cv-editor/component/kit-dnd/shared/decor/svgShapeCatalog";
import {
	HEADER_TOP_TWO_CARD_PULL,
	HEADER_TOP_TWO_CARD_TEXT_START,
	HEADER_TOP_TWO_SIDEBAR_WIDTH,
	HeaderTopTwoContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderTopTwoContainer";
import { resolveHeaderEntry } from "@/features/cv-editor/component/template/register/header/HeaderRegister";
import { decorItemSchema, type TemplateLayout } from "@/services/schemas/cvTemplate.schema";
import { DECOR_SHAPE_KEYS } from "@/services/schemas/decorShapes";
import { nairobi } from "../../../prisma/seedDatas/cv-template/two-columns/nairobi";

const el = (text: string) => createElement("i", null, text);
const layoutOf = (withPhoto: boolean) => ({ space: "sm", withPhoto }) as unknown as TemplateLayout;

function render(withPhoto: boolean) {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				layoutGeneral: { defaultStyles: { primaryColor: { name: "orange", primary: "-500" } } },
			},
		});
		return createElement(FormProvider, { ...methods, children });
	};
	return renderToStaticMarkup(
		createElement(
			ModelAndColorContext.Provider,
			{ value: { colors: [], modeles: [] } },
			createElement(
				CreateCvProvider,
				null,
				createElement(
					Wrapper,
					null,
					createElement(HeaderTopTwoContainer, {
						modelGeneral: layoutOf(withPhoto),
						photo: el("PHOTO"),
						titleCompo: el("NOM"),
						subTitleCompo: el("INTITULE"),
						contacts: [el("TEL"), el("MAIL")],
					}),
				),
			),
		),
	);
}

describe("HeaderTopTwo", () => {
	it("est enregistré comme header mono", () => {
		expect(resolveHeaderEntry("HeaderTopTwo").kind).toBe("mono");
	});

	it("carte atténuée (-300), arrondie, texte noir, avec nom en capitales puis coordonnées", () => {
		const html = render(true);
		expect(html).toContain("background-color:var(--orange-300)");
		expect(html).toContain("rounded-[36px]");
		expect(html).toContain("uppercase");
		expect(html).toContain("text-black");
		expect(html.indexOf("NOM")).toBeLessThan(html.indexOf("TEL"));
	});

	it("la photo est centrée dans une zone de la largeur de la sidebar", () => {
		const html = render(true);
		expect(html).toContain(`width:${HEADER_TOP_TWO_SIDEBAR_WIDTH}`);
		expect(html).toContain("justify-center");
		expect(html.indexOf("PHOTO")).toBeLessThan(html.indexOf("NOM"));
	});

	it("la carte déborde jusqu'au centre de la photo et le texte suit la zone", () => {
		const html = render(true);
		expect(html).toContain(`margin-left:${HEADER_TOP_TWO_CARD_PULL}`);
		expect(html).toContain(`padding-left:${HEADER_TOP_TWO_CARD_TEXT_START}`);
		expect(html).toContain("z-10");
	});

	it("le nom démarre 32 px après le bord de la photo, quelle que soit la largeur de page", () => {
		// la carte part du centre de la photo + 45 px : 75 (rayon) - 45 + 32 = 62 px
		expect(HEADER_TOP_TWO_CARD_TEXT_START).toBe("62px");
	});

	it("sans photo : pas de photo, la carte reste", () => {
		const html = render(false);
		expect(html).not.toContain("PHOTO");
		expect(html).toContain("NOM");
	});
});

describe("forme rounded-panel et offsetY", () => {
	it("est au catalogue et dans les clés autorisées", () => {
		expect(DECOR_SHAPE_KEYS).toContain("rounded-panel");
		expect(SVG_SHAPE_CATALOG["rounded-panel"].viewBox.width).toBe(338);
	});

	it("offsetY est borné à ±48", () => {
		const base = { kind: "svgShape", shape: "rounded-panel", zone: "sidebar", anchor: "top-left" };
		expect(decorItemSchema.safeParse({ ...base, offsetY: 24 }).success).toBe(true);
		expect(decorItemSchema.safeParse({ ...base, offsetY: 60 }).success).toBe(false);
	});
});

describe("seed Nairobi", () => {
	it("utilise HeaderTopTwo, sidebar à gauche et le panneau flottant sur la sidebar", () => {
		expect(nairobi.name).toBe("Nairobi");
		expect(nairobi.defaultStyles.components?.sectionHeader).toBe("HeaderTopTwo");
		expect(nairobi.structure.layout.sidebarSide).toBe("left");
		expect(nairobi.structure.layout.decor?.[0]).toMatchObject({
			shape: "rounded-panel",
			zone: "sidebar",
			color: "gray",
			// `-100` vaut #f5f5f5 avec le thème PrimeReact : le panneau ne se voyait pas sur fond blanc
			shade: "-200",
			padTop: 24,
			// le panneau suit la marge et la longueur de la sidebar
			fitContent: true,
		});
	});
});

describe("seed Nairobi — contour de la photo", () => {
	it("photo ronde à contour blanc de 6 px", () => {
		expect(nairobi.structure.layout.stylePhoto).toBe("circle");
		expect(nairobi.structure.layout.photoBorder).toEqual({ color: "white", width: 6 });
	});
});
