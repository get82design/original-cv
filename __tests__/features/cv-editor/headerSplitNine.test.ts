import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { CreateCvProvider } from "@/features/cv-editor/component/context/CreateCvContext";
import { ModelAndColorContext } from "@/features/cv-editor/component/context/ModelAndColorContext";
import {
	HEADER_SPLIT_NINE,
	HEADER_SPLIT_NINE_MAIN_HEIGHT,
	HEADER_SPLIT_NINE_SIDEBAR_HEIGHT,
	HeaderSplitNineMainContainer,
	HeaderSplitNineSidebarContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitNineContainer";
import {
	HeaderSplitNineMain,
	HeaderSplitNineSidebar,
} from "@/features/cv-editor/component/template/components/headers/HeaderSplitNine";
import { resolveHeaderEntry } from "@/features/cv-editor/component/template/register/header/HeaderRegister";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";

const el = (text: string) => createElement("i", null, text);
const layoutOf = (withPhoto: boolean) => ({ space: "sm", withPhoto }) as unknown as TemplateLayout;

function renderWithForm(node: ReactNode, header: Record<string, unknown> = {}) {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				photo: null,
				layoutGeneral: {
					layout: { withPhoto: true, space: "sm", stylePhoto: "circle" },
					defaultStyles: { primaryColor: { name: "orange", primary: "-500" } },
				},
				datas: {
					header: {
						settings: {
							content: { sizeModel: "13px", weightModel: 400, colorSelect: "white" },
							title: { sizeModel: "40px", weightModel: 700, colorSelect: "white" },
							subTitle: { sizeModel: "18px", weightModel: 400, colorSelect: "white" },
						},
						...header,
					},
				},
			},
		});
		return createElement(FormProvider, { ...methods, children });
	};
	return renderToStaticMarkup(
		createElement(
			ModelAndColorContext.Provider,
			{ value: { colors: [], modeles: [] } },
			createElement(CreateCvProvider, null, createElement(Wrapper, null, node)),
		),
	);
}

const { photoSize, photoLeft, photoTop, bandTop, bandHeight, nameLeft } = HEADER_SPLIT_NINE;

describe("HeaderSplitNine — géométrie", () => {
	it("le bandeau de la sidebar prolonge celui de la grande colonne : même haut, même épaisseur", () => {
		const main = renderWithForm(
			createElement(HeaderSplitNineMainContainer, {
				modelGeneral: layoutOf(true),
				photo: el("PHOTO"),
				titleCompo: el("NOM"),
				subTitleCompo: el("INTITULE"),
			}),
		);
		const sidebar = renderWithForm(
			createElement(HeaderSplitNineSidebarContainer, {
				modelGeneral: layoutOf(true),
				contacts: [el("C1")],
			}),
		);
		expect(main).toContain(`top:${bandTop}px;height:${bandHeight}px`);
		expect(sidebar).toContain(`top:${bandTop}px;height:${bandHeight}px`);
	});

	it("la photo chevauche le bandeau : elle dépasse au-dessus et en dessous", () => {
		expect(photoTop).toBeLessThan(bandTop);
		expect(photoTop + photoSize).toBeGreaterThan(bandTop + bandHeight);
	});

	it("le nom commence à droite de la photo, donc dans le bandeau", () => {
		expect(nameLeft).toBeGreaterThan(photoLeft + photoSize);
	});

	it("hauteurs des slots : la sidebar s'arrête au bas du bandeau, la grande colonne au bas de la photo", () => {
		expect(HEADER_SPLIT_NINE_SIDEBAR_HEIGHT).toBe(bandTop + bandHeight);
		expect(HEADER_SPLIT_NINE_MAIN_HEIGHT).toBeGreaterThanOrEqual(photoTop + photoSize);
	});
});

describe("HeaderSplitNine — registre", () => {
	it("split avec Sidebar et Main propres", () => {
		const entry = resolveHeaderEntry("HeaderSplitNine");
		expect(entry.kind).toBe("split");
		const eight = resolveHeaderEntry("HeaderSplitEight");
		if (entry.kind === "split" && eight.kind === "split") {
			expect(entry.Sidebar).not.toBe(eight.Sidebar);
			expect(entry.Main).not.toBe(eight.Main);
		}
	});
});

describe("HeaderSplitNineSidebarContainer", () => {
	const html = renderWithForm(
		createElement(HeaderSplitNineSidebarContainer, {
			modelGeneral: layoutOf(true),
			contacts: [el("TEL"), el("EMAIL")],
		}),
	);

	it("annule le padding de colonne : il démarre au coin et va jusqu'au bord de la page", () => {
		expect(html).toContain("margin:calc(-1 * var(--page-pad)) calc(-1 * var(--page-pad)) 0");
	});

	it("la sidebar reste grise au-dessus du bandeau : aucun bloc blanc ne recouvre le fond de la colonne", () => {
		expect(html).not.toContain("background-color:#ffffff");
		expect(html).not.toContain("background-color:white");
	});

	it("le bandeau est de la couleur du CV", () => {
		expect(html).toContain("background-color:var(--orange-500)");
	});

	it("titre encadré « Contact » puis les coordonnées", () => {
		expect(html).toContain(">Contact<");
		expect(html).toContain("border:2px solid var(--orange-500)");
		expect(html.indexOf(">Contact<")).toBeLessThan(html.indexOf("TEL"));
		expect(html.indexOf("TEL")).toBeLessThan(html.indexOf("EMAIL"));
	});

	it("les icônes prennent la couleur du bandeau", () => {
		expect(html).toContain("[&amp;_svg]:!text-[var(--cv-accent)]");
		expect(html).toContain("--cv-accent:var(--orange-500)");
	});
});

describe("HeaderSplitNineMainContainer", () => {
	const render = (withPhoto = true) =>
		renderWithForm(
			createElement(HeaderSplitNineMainContainer, {
				modelGeneral: layoutOf(withPhoto),
				photo: el("PHOTO"),
				titleCompo: el("NOMCOMPLET"),
				subTitleCompo: el("INTITULE"),
			}),
		);

	it("annule le padding de colonne et fait la hauteur du header", () => {
		const html = render();
		expect(html).toContain("margin:calc(-1 * var(--page-pad)) 0 0 calc(-1 * var(--page-pad))");
		expect(html).toContain(`height:${HEADER_SPLIT_NINE_MAIN_HEIGHT}px`);
	});

	it("le bandeau part du centre de la photo et franchit l'écart jusqu'à la sidebar", () => {
		const html = render();
		const center = photoLeft + photoSize / 2;
		expect(html).toContain(`left:${center}px;top:${bandTop}px`);
		expect(html).toContain(`width:calc(100% + 24px - ${center}px)`);
		expect(html).toContain("background-color:var(--orange-500)");
	});

	it("nom puis intitulé, en blanc et en capitales, par-dessus la sidebar (z-10)", () => {
		const html = render();
		expect(html.indexOf("NOMCOMPLET")).toBeLessThan(html.indexOf("INTITULE"));
		expect(html).toContain("text-white");
		expect(html).toContain("uppercase");
		expect(html).toContain("z-10");
	});

	it("la photo est au-dessus du bandeau et du nom (z-20) et placée à sa position", () => {
		const html = render();
		expect(html).toContain("z-20");
		expect(html).toContain(`left:${photoLeft}px;top:${photoTop}px`);
	});

	it("sans photo : pas de photo, le nom reste", () => {
		const html = render(false);
		expect(html).not.toContain("PHOTO");
		expect(html).toContain("NOMCOMPLET");
	});
});

describe("HeaderSplitNine — branchement des données", () => {
	it("le main affiche le nom du CV", () => {
		const html = renderWithForm(createElement(HeaderSplitNineMain), {
			title: "Kelly White",
			subtitle: "Art Director",
		});
		expect(html).toContain("Kelly White");
	});

	it("la sidebar affiche les contacts avec leurs icônes", () => {
		const html = renderWithForm(createElement(HeaderSplitNineSidebar), {
			email: "a@b.fr",
			phone: "0600000000",
			location: "Paris",
		});
		expect(html).toContain("a@b.fr");
		expect(html).toContain("0600000000");
		expect(html).toContain("<svg");
		expect(html).toContain(">Contact<");
	});
});

describe("HeaderSplitNine — taille de la photo et du bandeau", () => {
	it("photo de 240 px (plus petite qu'avant : 280 px), bandeau de 123 px", () => {
		expect(photoSize).toBe(240);
		expect(photoSize).toBeLessThan(280);
		expect(bandHeight).toBe(123);
	});

	it("la photo dépasse du bandeau d'à peu près autant au-dessus qu'au-dessous", () => {
		const above = bandTop - photoTop;
		const below = photoTop + photoSize - (bandTop + bandHeight);
		expect(above).toBeGreaterThan(0);
		expect(below).toBeGreaterThan(0);
		expect(Math.abs(above - below)).toBeLessThanOrEqual(5);
	});

	it("le nom commence à 30 px à droite de la photo", () => {
		expect(nameLeft - (photoLeft + photoSize)).toBe(30);
	});
});
