import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { CreateCvProvider } from "@/features/cv-editor/component/context/CreateCvContext";
import { ModelAndColorContext } from "@/features/cv-editor/component/context/ModelAndColorContext";
import {
	TITLE_WIDE_LETTERS,
	TitleSection,
} from "@/features/cv-editor/component/template/components/input-cv/section/TitleSection";

function render(letterSpacing: "normal" | "wide") {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				layoutGeneral: {
					layout: {
						titleSection: {
							textTransform: "uppercase",
							letterSpacing,
							withIcon: false,
							withLigneDessous: false,
							withLigneDessus: false,
							lineWeight: "sm",
						},
					},
					defaultStyles: {
						slugTemplate: "quito-split-serif",
						primaryColor: { name: "blue", primary: "-900" },
					},
				},
				datas: { description: { title: "Profil" } },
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
					createElement(TitleSection, {
						fieldName: "datas.description.settings.title",
						name: "datas.description.title",
						placeholder: "Présentation",
						watchInput: { sizeModel: "16px", weightModel: 700, colorSelect: "black" } as never,
					}),
				),
			),
		),
	);
}

describe("TitleSection — espacement des lettres", () => {
	it("wide : titre aéré (sur le conteneur et sur le champ)", () => {
		const html = render("wide");
		expect(html).toContain("tracking-[0.18em]");
		expect(html).toContain("[&amp;_input]:tracking-[0.18em]");
		expect(TITLE_WIDE_LETTERS).toContain("tracking-[0.18em]");
	});

	it("normal : aucun espacement ajouté (les autres templates ne changent pas)", () => {
		expect(render("normal")).not.toContain("tracking-[0.18em]");
	});

	it("le titre reste en capitales avec l'espacement", () => {
		expect(render("wide")).toContain("uppercase");
	});
});
