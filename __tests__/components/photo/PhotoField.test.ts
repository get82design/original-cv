import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { PhotoField } from "../../../src/components/photo/PhotoField";
import type { StylePhoto } from "../../../src/services/schemas/cvTemplate.schema";

type Values = Record<string, unknown>;

function render(stylePhoto: StylePhoto, values: Values = {}, size = 140) {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({ defaultValues: { photo: null, ...values } });
		return createElement(FormProvider, { ...methods, children });
	};
	return renderToStaticMarkup(
		createElement(Wrapper, null, createElement(PhotoField, { name: "photo", stylePhoto, size })),
	);
}

const WITH_BORDER = {
	layoutGeneral: {
		layout: { photoBorder: { color: "primaryColor", width: 4 } },
		defaultStyles: { primaryColor: { name: "yellow", primary: "-600" } },
	},
};

describe("PhotoField", () => {
	it("cercle sans bordure : rendu historique (image sur le bouton, pas de span)", () => {
		const html = render("circle");
		expect(html).toContain("rounded-full");
		expect(html).toContain("width:140px");
		expect(html).toContain("background-image:url(");
		expect(html).not.toContain("clip-path");
		expect(html).not.toContain("<span");
	});

	it("losange : boîte × √2 découpée en polygone, sans bordure", () => {
		const html = render("diamond");
		expect(html).toContain("width:198px");
		expect(html).toContain("height:198px");
		expect(html).toContain("clip-path:polygon(50% 0, 100% 50%, 50% 100%, 0 50%)");
		expect(html).toContain("background-image:url(");
	});

	it("losange bordé : le bouton prend la couleur de la bordure, l'image est dans un span retiré", () => {
		const html = render("diamond", WITH_BORDER);
		expect(html).toContain("background-color:var(--yellow-600)");
		expect(html).toContain("<span");
		expect(html).toContain("inset:5.66px");
		// le clip-path est sur le bouton et sur le span (deux losanges emboîtés)
		expect(html.match(/clip-path:polygon/g)).toHaveLength(2);
	});

	it("cercle bordé : mêmes règles, retrait = épaisseur de la bordure", () => {
		const html = render("circle", WITH_BORDER);
		expect(html).toContain("background-color:var(--yellow-600)");
		expect(html).toContain("inset:4px");
		expect(html).not.toContain("clip-path");
	});

	it("hors éditeur de CV (pas de layoutGeneral) : aucune bordure, ne plante pas", () => {
		const html = render("rounded", {});
		expect(html).not.toContain("<span");
		expect(html).toContain("rounded-2xl");
	});
});

describe("PhotoField — bulle", () => {
	it("bulle sans bordure : classes d'arrondi sur le bouton, taille inchangée", () => {
		const html = render("bubble");
		expect(html).toContain("rounded-full");
		expect(html).toContain("rounded-bl-none");
		expect(html).toContain("width:140px");
		expect(html).not.toContain("clip-path");
	});

	it("bulle à bordure blanche : même arrondi sur le bouton et sur l'image", () => {
		const html = render("bubble", {
			layoutGeneral: { layout: { photoBorder: { color: "white", width: 4 } } },
		});
		expect(html).toContain("background-color:var(--white)");
		expect(html).toContain("inset:4px");
		expect(html.match(/rounded-bl-none/g)).toHaveLength(2);
	});
});

describe("PhotoField — recentrage", () => {
	const PHOTO = "data:image/jpeg;base64,abc";

	it("bouton « Recentrer » affiché quand une photo existe, ignoré par capture et PDF", () => {
		const html = render("circle", { photo: PHOTO });
		expect(html).toContain('aria-label="Recentrer la photo"');
		expect(html).toContain('data-preview-ignore="true"');
	});

	it("pas de bouton « Recentrer » sans photo (avatar par défaut)", () => {
		expect(render("circle")).not.toContain("Recentrer la photo");
	});

	it("pas de bouton « Recentrer » en lecture seule", () => {
		const Wrapper = ({ children }: { children: ReactNode }) => {
			const methods = useForm<FieldValues>({ defaultValues: { photo: PHOTO } });
			return createElement(FormProvider, { ...methods, children });
		};
		const html = renderToStaticMarkup(
			createElement(Wrapper, null, createElement(PhotoField, { name: "photo", editable: false })),
		);
		expect(html).not.toContain("Recentrer la photo");
	});
});
