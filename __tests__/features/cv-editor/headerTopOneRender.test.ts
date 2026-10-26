import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { CreateCvProvider } from "@/features/cv-editor/component/context/CreateCvContext";
import { ModelAndColorContext } from "@/features/cv-editor/component/context/ModelAndColorContext";
import { HeaderTopOne } from "@/features/cv-editor/component/template/components/headers/HeaderTopOne";

const DESCRIPTION = "Je suis une description de test";

function render(descriptionInHeader: boolean) {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				photo: null,
				layoutGeneral: {
					layout: { withPhoto: true, space: "sm", stylePhoto: "circle", descriptionInHeader },
					defaultStyles: { primaryColor: { name: "taupe", primary: "-600" } },
				},
				datas: {
					description: {
						content: { description: DESCRIPTION },
						settings: { content: { sizeModel: "12px", weightModel: 400, colorSelect: "black" } },
					},
				},
			},
		});
		return createElement(FormProvider, { ...methods, children });
	};
	// Couleurs et modèles viennent normalement du serveur : listes vides ici.
	return renderToStaticMarkup(
		createElement(
			ModelAndColorContext.Provider,
			{ value: { colors: [], modeles: [] } },
			createElement(
				CreateCvProvider,
				null,
				createElement(Wrapper, null, createElement(HeaderTopOne)),
			),
		),
	);
}

describe("HeaderTopOne — branchement des données", () => {
	it("avec descriptionInHeader : la description du CV est affichée dans le header", () => {
		expect(render(true)).toContain(DESCRIPTION);
	});

	it("sans descriptionInHeader : pas de description dans le header", () => {
		expect(render(false)).not.toContain(DESCRIPTION);
	});
});
