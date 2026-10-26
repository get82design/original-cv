import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { CreateCvProvider } from "@/features/cv-editor/component/context/CreateCvContext";
import { ModelAndColorContext } from "@/features/cv-editor/component/context/ModelAndColorContext";
import {
	HEADER_SPLIT_EIGHT_NAME_GAP_PX,
	HEADER_SPLIT_EIGHT_PHOTO_OVERHANG_PX,
	HEADER_SPLIT_EIGHT_PHOTO_SIZE,
	HeaderSplitEightMainContainer,
	HeaderSplitEightSidebarContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitEightContainer";
import {
	HeaderSplitEightMain,
	HeaderSplitEightSidebar,
} from "@/features/cv-editor/component/template/components/headers/HeaderSplitEight";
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
					layout: { withPhoto: true, space: "sm", stylePhoto: "rounded" },
					defaultStyles: { primaryColor: { name: "black", primary: "" } },
				},
				datas: {
					header: {
						settings: {
							content: { sizeModel: "13px", weightModel: 400, colorSelect: "black" },
							prenom: { sizeModel: "56px", weightModel: 300, colorSelect: "black" },
							nom: { sizeModel: "56px", weightModel: 300, colorSelect: "black" },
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

describe("HeaderSplitEight — géométrie", () => {
	it("la photo est centrée sur la jonction des colonnes (milieu de l'écart de 24 px)", () => {
		// bord gauche de la photo = bord gauche du main − débord ; son centre doit tomber 12 px avant le main
		const centerFromMainLeft =
			-HEADER_SPLIT_EIGHT_PHOTO_OVERHANG_PX + HEADER_SPLIT_EIGHT_PHOTO_SIZE / 2;
		expect(centerFromMainLeft).toBe(-12);
	});

	it("le débord dans la sidebar vaut la moitié de la photo plus la moitié de l'écart", () => {
		expect(HEADER_SPLIT_EIGHT_PHOTO_OVERHANG_PX).toBe(HEADER_SPLIT_EIGHT_PHOTO_SIZE / 2 + 12);
	});
});

describe("HeaderSplitEight — registre", () => {
	it("split avec Sidebar et Main propres", () => {
		const entry = resolveHeaderEntry("HeaderSplitEight");
		expect(entry.kind).toBe("split");
		const six = resolveHeaderEntry("HeaderSplitSix");
		if (entry.kind === "split" && six.kind === "split") {
			expect(entry.Sidebar).not.toBe(six.Sidebar);
			expect(entry.Main).not.toBe(six.Main);
		}
	});
});

describe("HeaderSplitEightSidebarContainer", () => {
	const html = renderWithForm(
		createElement(HeaderSplitEightSidebarContainer, {
			modelGeneral: layoutOf(true),
			phoneCompo: el("TEL"),
			emailCompo: el("EMAIL"),
			locationCompo: el("LIEU"),
			drivingLicenseCompo: el("PERMIS"),
		}),
	);

	it("coordonnées dans l'ordre téléphone, e-mail, lieu, permis", () => {
		const order = ["TEL", "EMAIL", "LIEU", "PERMIS"].map((s) => html.indexOf(s));
		expect(order.every((i) => i >= 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
	});

	it("le texte s'arrête avant la photo : marge droite calculée sur la marge de page", () => {
		expect(html).toContain("padding-right:calc(max(0px, calc(112px - var(--page-pad))) + 12px)");
	});

	it("le bloc fait au moins la hauteur de la photo : les sections commencent sous elle", () => {
		expect(html).toContain(`min-height:${HEADER_SPLIT_EIGHT_PHOTO_SIZE + 24}px`);
	});
});

describe("HeaderSplitEightMainContainer", () => {
	const render = (withPhoto = true) =>
		renderWithForm(
			createElement(HeaderSplitEightMainContainer, {
				modelGeneral: layoutOf(withPhoto),
				photo: el("PHOTO"),
				firstNameCompo: el("PRENOM"),
				lastNameCompo: el("NOMFAMILLE"),
				subTitleCompo: el("INTITULE"),
			}),
		);

	it("photo, puis prénom, nom et intitulé, dans cet ordre", () => {
		const html = render();
		const order = ["PHOTO", "PRENOM", "NOMFAMILLE", "INTITULE"].map((s) => html.indexOf(s));
		expect(order.every((i) => i >= 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
	});

	it("la photo déborde dans la sidebar (marge gauche négative) et passe au-dessus de son fond", () => {
		const html = render();
		expect(html).toContain(`margin-left:-${HEADER_SPLIT_EIGHT_PHOTO_OVERHANG_PX}px`);
		expect(html).toContain("relative z-10");
	});

	it("le NOM et l'intitulé sont en capitales ; le prénom ne l'est pas", () => {
		const html = render();
		const last = html.slice(html.indexOf("margin-top:-6px") - 80, html.indexOf("NOMFAMILLE"));
		expect(last).toContain("uppercase");
		expect(HEADER_SPLIT_EIGHT_NAME_GAP_PX).toBe(-6);
		const first = html.slice(html.indexOf("PHOTO"), html.indexOf("PRENOM"));
		expect(first).not.toContain("uppercase");
	});

	it("sans photo : pas de photo ni de débord, le nom reste", () => {
		const html = render(false);
		expect(html).not.toContain("PHOTO");
		expect(html).not.toContain("margin-left:-");
		expect(html).toContain("NOMFAMILLE");
	});
});

describe("HeaderSplitEight — branchement des données", () => {
	it("la sidebar affiche les contacts du CV, sans icône", () => {
		const html = renderWithForm(createElement(HeaderSplitEightSidebar), {
			email: "a@b.fr",
			phone: "0600000000",
			location: "Paris",
		});
		expect(html).toContain("a@b.fr");
		expect(html).toContain("0600000000");
		expect(html).toContain("Paris");
		expect(html).not.toContain("<svg");
	});

	it("le main affiche prénom puis nom depuis leurs champs séparés", () => {
		const html = renderWithForm(createElement(HeaderSplitEightMain), {
			prenom: "Prénom",
			nom: "Dupont",
		});
		expect(html).toContain("Dupont");
		expect(html.indexOf("Prénom")).toBeLessThan(html.indexOf("Dupont"));
	});
});
