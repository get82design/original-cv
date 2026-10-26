import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { HeaderTopOneContainer } from "@/features/cv-editor/component/template/components/headers/content/HeaderTopOneContainer";
import { resolveHeaderEntry } from "@/features/cv-editor/component/template/register/header/HeaderRegister";
import type { TemplateLayout } from "@/services/schemas/cvTemplate.schema";

const layout = { space: "sm", withPhoto: true } as unknown as TemplateLayout;
const el = (text: string) => createElement("i", null, text);

const withForm = (node: ReactNode) => {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				layoutGeneral: { defaultStyles: { primaryColor: { name: "taupe", primary: "-600" } } },
			},
		});
		return createElement(FormProvider, { ...methods, children });
	};
	return renderToStaticMarkup(createElement(Wrapper, null, node));
};

const render = (props: { withPhoto?: boolean; description?: boolean } = {}) =>
	withForm(
		createElement(HeaderTopOneContainer, {
			modelGeneral: { ...layout, withPhoto: props.withPhoto ?? true },
			photo: el("PHOTO"),
			titleCompo: el("NOM"),
			subTitleCompo: el("INTITULE"),
			descriptionCompo: props.description ? el("DESCRIPTION") : undefined,
			locationCompo: el("ADRESSE"),
			emailCompo: el("EMAIL"),
			phoneCompo: el("TEL"),
			birthDateCompo: el("AGE"),
			drivingLicenseCompo: el("PERMIS"),
		}),
	);

describe("HeaderTopOneContainer", () => {
	it("enregistré comme header mono (placement top)", () => {
		expect(resolveHeaderEntry("HeaderTopOne").kind).toBe("mono");
	});

	it("photo, nom, intitulé puis description, dans cet ordre", () => {
		const html = render({ description: true });
		const order = ["PHOTO", "NOM", "INTITULE", "DESCRIPTION"].map((s) => html.indexOf(s));
		expect(order.every((i) => i >= 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
	});

	it("sans description fournie : aucune zone de description", () => {
		expect(render({ description: false })).not.toContain("DESCRIPTION");
	});

	it("sans photo : la photo n'est pas rendue", () => {
		const html = render({ withPhoto: false });
		expect(html).not.toContain("PHOTO");
		expect(html).toContain("NOM");
	});

	it("adresse, e-mail, téléphone, âge et permis sont sur la même rangée, dans cet ordre", () => {
		const html = render();
		const row = html.slice(html.indexOf("justify-between"));
		const order = ["ADRESSE", "EMAIL", "TEL", "AGE", "PERMIS"].map((s) => row.indexOf(s));
		expect(order.every((i) => i >= 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
		// une seule rangée de contacts
		expect(html.match(/justify-between/g)).toHaveLength(1);
	});

	it("la rangée de contacts s'étend sur toute la largeur, sous le nom et la description", () => {
		const html = render({ description: true });
		expect(html.indexOf("justify-between")).toBeGreaterThan(html.indexOf("DESCRIPTION"));
		expect(html).toContain("w-full flex flex-wrap items-center justify-between");
	});
});

describe("HeaderTopOneContainer — côté de la photo", () => {
	const side = (photoSide: "left" | "right") =>
		withForm(
			createElement(HeaderTopOneContainer, {
				modelGeneral: { ...layout, photoSide } as unknown as TemplateLayout,
				photo: el("PHOTO"),
				titleCompo: el("NOM"),
				subTitleCompo: el("INTITULE"),
				locationCompo: el("ADRESSE"),
				emailCompo: el("EMAIL"),
				phoneCompo: el("TEL"),
				birthDateCompo: el("AGE"),
				drivingLicenseCompo: el("PERMIS"),
			}),
		);

	it("photo à gauche par défaut : rangée dans le sens normal", () => {
		expect(side("left")).not.toContain("flex-row-reverse");
	});

	it("photo à droite : rangée inversée, le texte reste dans le même bloc", () => {
		const html = side("right");
		expect(html).toContain("flex-row-reverse");
		expect(html).toContain("NOM");
	});
});
