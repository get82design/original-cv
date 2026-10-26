import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import {
	HEADER_SPLIT_FOUR_BAND_BLEED_PX,
	HEADER_SPLIT_FOUR_CONTACTS_TOP_GAP_PX,
	HeaderSplitFourMainContainer,
	HeaderSplitFourSidebarContainer,
} from "@/features/cv-editor/component/template/components/headers/content/HeaderSplitFourContainer";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";

const layout = { space: "sm", withPhoto: true } as unknown as TemplateLayout;
const el = (text: string) => createElement("i", null, text);

const withForm = (node: ReactNode) => {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				layoutGeneral: { defaultStyles: { primaryColor: { name: "amber", primary: "-500" } } },
			},
		});
		return createElement(FormProvider, { ...methods, children });
	};
	return renderToStaticMarkup(createElement(Wrapper, null, node));
};

describe("HeaderSplitFourSidebarContainer", () => {
	const render = (withPhoto: boolean) =>
		withForm(
			createElement(HeaderSplitFourSidebarContainer, {
				modelGeneral: { ...layout, withPhoto },
				photo: el("PHOTO"),
				emailCompo: el("EMAIL"),
				phoneCompo: el("PHONE"),
				locationCompo: el("LIEU"),
				drivingLicenseCompo: el("PERMIS"),
			}),
		);

	it("les contacts sont descendus sous la photo", () => {
		const html = render(true);
		expect(html).toContain(`margin-top:${HEADER_SPLIT_FOUR_CONTACTS_TOP_GAP_PX}px`);
		expect(html.indexOf("PHOTO")).toBeLessThan(html.indexOf("EMAIL"));
		expect(HEADER_SPLIT_FOUR_CONTACTS_TOP_GAP_PX).toBeGreaterThanOrEqual(50);
	});

	it("sans photo : les contacts sont affichés, la photo non", () => {
		const html = render(false);
		expect(html).not.toContain("PHOTO");
		expect(html).toContain("EMAIL");
	});
});

describe("HeaderSplitFourMainContainer", () => {
	const html = withForm(
		createElement(HeaderSplitFourMainContainer, {
			modelGeneral: layout,
			titleCompo: el("NOM"),
			subTitleCompo: el("INTITULE"),
		}),
	);

	it("le bandeau déborde à gauche jusqu'au trait de colonne", () => {
		expect(html).toContain(`margin-left:-${HEADER_SPLIT_FOUR_BAND_BLEED_PX}px`);
	});

	it("le fond du bandeau passe sous la couche de décor (z-index -2 < -1)", () => {
		expect(html).toContain("z-index:-2");
		expect(html).toContain("background-color:var(--gray-100)");
	});

	it("la barre d'accent est dans la couleur principale, au-dessus du fond, centrée sur le trait", () => {
		expect(html).toContain("background-color:var(--amber-500)");
		expect(html).toContain("width:6px");
		// 6 px de barre sur un trait de 3 px : elle dépasse de 1,5 px de chaque côté
		expect(html).toContain("left:-1.5px");
	});

	it("le nom et l'intitulé sont rendus dans le bandeau", () => {
		expect(html).toContain("NOM");
		expect(html).toContain("INTITULE");
	});
});
