import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { CreateCvProvider } from "@/features/cv-editor/component/context/CreateCvContext";
import { ModelAndColorContext } from "@/features/cv-editor/component/context/ModelAndColorContext";
import {
	HEADER_SPLIT_SEVEN_NAME_GAP_PX,
	HeaderSplitSevenMainContainer,
	HeaderSplitSevenSidebarContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitSevenContainer";
import {
	HeaderSplitSevenMain,
	HeaderSplitSevenSidebar,
} from "@/features/cv-editor/component/template/components/headers/HeaderSplitSeven";
import { resolveHeaderEntry } from "@/features/cv-editor/component/template/register/header/HeaderRegister";
import { CvPrintChromeProvider } from "@/features/cv-editor/print/CvPrintChromeContext";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";

const el = (text: string) => createElement("i", null, text);
const layoutOf = (withPhoto: boolean) => ({ space: "sm", withPhoto }) as unknown as TemplateLayout;
const LABEL_MARK = "opacity:0.65";
const count = (html: string, needle: string) => html.split(needle).length - 1;

const CONTENT = { sizeModel: "13px", weightModel: 400, colorSelect: "black" };

function renderWithData(
	node: ReactNode,
	header: Record<string, unknown> = {},
	options: { print?: boolean } = {},
) {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				photo: null,
				layoutGeneral: {
					layout: { withPhoto: true, space: "sm", stylePhoto: "circle" },
					defaultStyles: { primaryColor: { name: "taupe", primary: "-600" } },
				},
				datas: {
					header: {
						settings: {
							content: CONTENT,
							prenom: { sizeModel: "64px", weightModel: 400, colorSelect: "black" },
							nom: { sizeModel: "64px", weightModel: 400, colorSelect: "black" },
						},
						...header,
					},
				},
			},
		});
		return createElement(FormProvider, { ...methods, children });
	};
	const tree = createElement(
		ModelAndColorContext.Provider,
		{ value: { colors: [], modeles: [] } },
		createElement(CreateCvProvider, null, createElement(Wrapper, null, node)),
	);
	return renderToStaticMarkup(
		options.print ? createElement(CvPrintChromeProvider, { showSignature: true }, tree) : tree,
	);
}

const FILLED = {
	email: "a@b.fr",
	phone: "0600000000",
	location: "Lyon",
	birthDate: "1990-05-12",
	birthDateDisplay: "age",
	drivingLicenses: ["B"],
	hasVehicle: true,
};

describe("HeaderSplitSeven — registre", () => {
	it("split avec Sidebar et Main propres", () => {
		const entry = resolveHeaderEntry("HeaderSplitSeven");
		expect(entry.kind).toBe("split");
		const six = resolveHeaderEntry("HeaderSplitSix");
		if (entry.kind === "split" && six.kind === "split") {
			expect(entry.Sidebar).not.toBe(six.Sidebar);
			expect(entry.Main).not.toBe(six.Main);
		}
	});
});

describe("HeaderSplitSevenSidebarContainer", () => {
	const render = (withPhoto: boolean) =>
		renderWithData(
			createElement(HeaderSplitSevenSidebarContainer, {
				modelGeneral: layoutOf(withPhoto),
				photo: el("PHOTO"),
				contacts: [el("C1"), el("C2"), el("C3")],
			}),
		);

	it("photo centrée puis contacts, dans l'ordre", () => {
		const html = render(true);
		const order = ["PHOTO", "C1", "C2", "C3"].map((s) => html.indexOf(s));
		expect([...order].sort((a, b) => a - b)).toEqual(order);
		expect(order.every((i) => i >= 0)).toBe(true);
		expect(html).toContain("items-center");
	});

	it("sans photo : les contacts restent", () => {
		const html = render(false);
		expect(html).not.toContain("PHOTO");
		expect(html).toContain("C1");
	});
});

describe("HeaderSplitSevenMainContainer", () => {
	const html = renderWithData(
		createElement(HeaderSplitSevenMainContainer, {
			modelGeneral: layoutOf(true),
			firstNameCompo: el("PRENOM"),
			lastNameCompo: el("NOMFAMILLE"),
			subTitleCompo: el("INTITULE"),
		}),
	);

	it("prénom, nom puis intitulé", () => {
		const order = ["PRENOM", "NOMFAMILLE", "INTITULE"].map((s) => html.indexOf(s));
		expect([...order].sort((a, b) => a - b)).toEqual(order);
		expect(order.every((i) => i >= 0)).toBe(true);
	});

	it("une étoile à droite de chaque ligne du nom (deux étoiles)", () => {
		expect(count(html, "data-cv-star")).toBe(2);
	});

	it("la 2e ligne du nom est rapprochée de la 1re", () => {
		expect(HEADER_SPLIT_SEVEN_NAME_GAP_PX).toBeLessThan(0);
		expect(html).toContain(`margin-top:${HEADER_SPLIT_SEVEN_NAME_GAP_PX}px`);
	});
});

describe("HeaderSplitSevenSidebar — contacts empilés", () => {
	const sidebar = (header: Record<string, unknown>, print = false) =>
		renderWithData(createElement(HeaderSplitSevenSidebar), header, { print });

	it("éditeur : cinq contacts, icône au-dessus de la valeur, centrés, sans titre", () => {
		const html = sidebar({});
		expect(count(html, "flex w-full min-w-0 flex-col items-center gap-1 text-center")).toBe(5);
		expect(count(html, "<svg")).toBeGreaterThanOrEqual(5);
		// pas de titre « Adresse » / « E-mail »… au-dessus des valeurs (variante empilée)
		expect(count(html, LABEL_MARK)).toBe(0);
		expect(html).not.toContain(">Adresse</span>");
	});

	it("PDF, tout renseigné : cinq cellules", () => {
		expect(
			count(sidebar(FILLED, true), "flex w-full min-w-0 flex-col items-center gap-1 text-center"),
		).toBe(5);
	});

	it("PDF, contacts vides : aucune cellule (ni icône orpheline)", () => {
		const html = sidebar({}, true);
		expect(count(html, "flex w-full min-w-0 flex-col items-center gap-1 text-center")).toBe(0);
	});

	it("PDF, seulement e-mail et téléphone : deux cellules", () => {
		const html = sidebar({ email: "a@b.fr", phone: "0600000000" }, true);
		expect(count(html, "flex w-full min-w-0 flex-col items-center gap-1 text-center")).toBe(2);
	});
});

describe("HeaderSplitSevenMain — branchement des données", () => {
	it("prénom et nom viennent de leurs champs séparés", () => {
		const html = renderWithData(createElement(HeaderSplitSevenMain), {
			prenom: "Célia",
			nom: "Naudin",
			subtitle: "Chargée de communication",
		});
		expect(html).toContain("Célia");
		expect(html).toContain("Naudin");
		expect(html.indexOf("Célia")).toBeLessThan(html.indexOf("Naudin"));
	});
});
