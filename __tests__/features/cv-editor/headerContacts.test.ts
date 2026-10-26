import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { CreateCvProvider } from "@/features/cv-editor/component/context/CreateCvContext";
import { ModelAndColorContext } from "@/features/cv-editor/component/context/ModelAndColorContext";
import { HeaderTopOne } from "@/features/cv-editor/component/template/components/headers/HeaderTopOne";
import { CvPrintChromeProvider } from "@/features/cv-editor/print/CvPrintChromeContext";

// Marque propre au titre d'une cellule de contact (le titre est au-dessus de la valeur).
const LABEL_MARK = "opacity:0.65";

type Header = Record<string, unknown>;

const FILLED: Header = {
	email: "a@b.fr",
	phone: "0600000000",
	location: "Lyon",
	birthDate: "1990-05-12",
	birthDateDisplay: "age",
	drivingLicenses: ["B"],
	hasVehicle: true,
};

function render(options: {
	contactsStyle?: "inline" | "labeled";
	header?: Header;
	print?: boolean;
}) {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				photo: null,
				layoutGeneral: {
					layout: {
						withPhoto: true,
						space: "sm",
						stylePhoto: "circle",
						...(options.contactsStyle ? { contactsStyle: options.contactsStyle } : {}),
					},
					defaultStyles: { primaryColor: { name: "blue", primary: "-800" } },
				},
				datas: {
					header: {
						settings: { content: { sizeModel: "12px", weightModel: 400, colorSelect: "black" } },
						...(options.header ?? {}),
					},
				},
			},
		});
		return createElement(FormProvider, { ...methods, children });
	};
	const tree = createElement(
		ModelAndColorContext.Provider,
		{ value: { colors: [], modeles: [] } },
		createElement(
			CreateCvProvider,
			null,
			createElement(Wrapper, null, createElement(HeaderTopOne)),
		),
	);
	return renderToStaticMarkup(
		options.print ? createElement(CvPrintChromeProvider, { showSignature: true }, tree) : tree,
	);
}

const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("HeaderTopOne — contacts sur une ligne (défaut)", () => {
	it("aucun titre au-dessus des valeurs", () => {
		const html = render({});
		expect(count(html, LABEL_MARK)).toBe(0);
		expect(html).not.toContain(">Adresse</span>");
	});
});

describe("HeaderTopOne — contacts sur deux lignes (labeled)", () => {
	it("éditeur : une cellule par contact, avec les cinq titres dans l'ordre", () => {
		const html = render({ contactsStyle: "labeled" });
		expect(count(html, LABEL_MARK)).toBe(5);
		const order = [
			">Adresse</span>",
			">E-mail</span>",
			">Téléphone</span>",
			">Âge</span>",
			">Permis</span>",
		].map((s) => html.indexOf(s));
		expect(order.every((i) => i >= 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
	});

	it("chaque cellule : icône à gauche alignée en haut, puis le titre au-dessus de la valeur", () => {
		const html = render({ contactsStyle: "labeled" });
		expect(count(html, "flex min-w-0 items-start gap-2")).toBe(5);
		const cell = html.slice(html.indexOf("flex min-w-0 items-start gap-2"));
		expect(cell.indexOf("<svg")).toBeGreaterThan(-1);
		expect(cell.indexOf("<svg")).toBeLessThan(cell.indexOf(">Adresse</span>"));
	});

	it("les cinq contacts restent dans la même rangée pleine largeur", () => {
		const html = render({ contactsStyle: "labeled" });
		expect(count(html, "justify-between")).toBe(1);
	});

	it("l'âge devient « Naissance » quand la date est affichée", () => {
		const html = render({
			contactsStyle: "labeled",
			header: { ...FILLED, birthDateDisplay: "date" },
		});
		expect(html).toContain(">Naissance</span>");
		expect(html).not.toContain(">Âge</span>");
	});

	it("PDF, tout renseigné : les cinq cellules sont là", () => {
		const html = render({ contactsStyle: "labeled", header: FILLED, print: true });
		expect(count(html, LABEL_MARK)).toBe(5);
	});

	it("PDF, contacts vides : aucune cellule orpheline (ni titre, ni icône)", () => {
		const html = render({ contactsStyle: "labeled", print: true });
		expect(count(html, LABEL_MARK)).toBe(0);
		expect(html).not.toContain(">Adresse</span>");
	});

	it("PDF, certains contacts seulement : seuls les renseignés apparaissent", () => {
		const html = render({
			contactsStyle: "labeled",
			header: { email: "a@b.fr", phone: "0600000000" },
			print: true,
		});
		expect(count(html, LABEL_MARK)).toBe(2);
		expect(html).toContain(">E-mail</span>");
		expect(html).toContain(">Téléphone</span>");
		expect(html).not.toContain(">Adresse</span>");
		expect(html).not.toContain(">Permis</span>");
	});
});
