import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { CvSignature } from "@/features/cv-editor/component/brand/CvSignature";
import { CvSignatureVariantProvider } from "@/features/cv-editor/component/context/CvSignatureVariantContext";
import type { CvSignatureVariantId } from "@/features/cv-editor/utils/cvSignatureVariants";
import { decorItemSchema } from "@/services/schemas/cvTemplate.schema";

type LayoutValues = {
	decor?: unknown[];
	sidebarFooter?: boolean;
	sidebarSide?: "left" | "right";
	sidebarTheme?: { bgColor: string; shadeBgColor?: string; fg?: "auto" | "black" | "white" };
};

/** Repère du SVG de triangles de l'habillage « Angles » (le logo contient aussi des polygones). */
const CORNERS_DECOR = 'viewBox="0 0 100 32"';

/** Signature rendue dans un formulaire de CV avec le layout donné et l'habillage d'export choisi. */
function renderSignature(
	layout: LayoutValues,
	variant: CvSignatureVariantId,
	pageLayout = "TwoColumnSideBar",
) {
	const Wrapper = ({ children }: { children: ReactNode }) => {
		const methods = useForm<FieldValues>({
			defaultValues: {
				layoutGeneral: {
					layout,
					defaultStyles: {
						primaryColor: { name: "teal", primary: "-600" },
						components: { pageLayout },
					},
				},
			},
		});
		return createElement(FormProvider, { ...methods, children });
	};
	return renderToStaticMarkup(
		createElement(
			Wrapper,
			null,
			createElement(
				CvSignatureVariantProvider,
				// biome-ignore lint/correctness/noChildrenProp: createElement dans un .ts, children est un prop requis
				{ initialVariant: variant, children: createElement(CvSignature) },
			),
		),
	);
}

describe("CvSignature et décors du template", () => {
	it("sans décor, l'habillage « Angles » choisi à l'export s'applique (triangles)", () => {
		const html = renderSignature({}, "corners");
		expect(html).toContain(CORNERS_DECOR);
	});

	it("sans décor, l'habillage « Bande » s'applique", () => {
		const html = renderSignature({}, "band");
		expect(html).toContain("data-cv-signature");
		expect(html).toContain("height:44px");
	});

	it("décor en bas de page : « Angles » et « Bande » retombent sur le sobre", () => {
		const layout = {
			decor: [decorItemSchema.parse({ kind: "cornerTriangle", anchor: "bottom-right" })],
		};
		for (const variant of ["corners", "band"] as const) {
			const html = renderSignature(layout, variant);
			expect(html).toContain("data-cv-signature");
			expect(html).not.toContain(CORNERS_DECOR);
			expect(html).not.toContain("height:44px");
		}
	});

	it("Seville (sidebarFooter) : même règle, la signature reste sobre", () => {
		const html = renderSignature({ sidebarFooter: true }, "corners");
		expect(html).toContain("data-cv-signature");
		expect(html).not.toContain(CORNERS_DECOR);
	});

	it("décor en haut de page seulement : l'habillage choisi est conservé", () => {
		const layout = {
			decor: [decorItemSchema.parse({ kind: "cornerTriangle", anchor: "top-left" })],
		};
		expect(renderSignature(layout, "corners")).toContain(CORNERS_DECOR);
	});

	it("la mention et le logo restent présents avec un décor en bas", () => {
		const html = renderSignature({ sidebarFooter: true }, "minimal");
		expect(html).toContain("Édité sur originalcv.fr");
	});
});

describe("CvSignature et bandeau de pied", () => {
	it("un bandeau de pied occupe le bas : « Angles » et « Bande » retombent sur le sobre", () => {
		const layout = {
			decor: [decorItemSchema.parse({ kind: "footerBand", zone: "page", anchor: "bottom" })],
		};
		for (const variant of ["corners", "band"] as const) {
			const html = renderSignature(layout, variant);
			expect(html).toContain("data-cv-signature");
			expect(html).not.toContain(CORNERS_DECOR);
			expect(html).not.toContain("height:44px");
		}
	});
});

describe("CvSignature — mention sur sidebar sombre", () => {
	const mention = (html: string) =>
		html.match(/<span[^>]*style="color:([^"]+)"[^>]*>Édité sur originalcv\.fr/)?.[1];

	const athensLike = {
		sidebarTheme: { bgColor: "gray", shadeBgColor: "-900", fg: "white" as const },
		decor: [decorItemSchema.parse({ kind: "footerBand", zone: "page", anchor: "bottom" })],
	};

	it("sidebar sombre à gauche : mention en blanc (logo inchangé)", () => {
		const html = renderSignature(athensLike, "minimal");
		expect(mention(html)).toBe("#ffffff");
		expect(html).toContain("--logo-ink:#1d1d1b");
	});

	it("même chose quand l'habillage choisi est « Angles » (forcé en sobre par le bandeau)", () => {
		expect(mention(renderSignature(athensLike, "corners"))).toBe("#ffffff");
	});

	it("sidebar claire : mention en noir d'impression", () => {
		const light = {
			sidebarTheme: { bgColor: "primaryColor", shadeBgColor: "-100", fg: "black" as const },
		};
		expect(mention(renderSignature(light, "minimal"))).toBe("#1d1d1b");
	});

	it("sidebar sombre à droite, ou CV sans sidebar : noir", () => {
		expect(mention(renderSignature({ ...athensLike, sidebarSide: "right" }, "minimal"))).toBe(
			"#1d1d1b",
		);
		expect(mention(renderSignature(athensLike, "minimal", "OneColumnModel"))).toBe("#1d1d1b");
	});

	it("sans thème de sidebar : noir", () => {
		expect(mention(renderSignature({}, "minimal"))).toBe("#1d1d1b");
	});

	it("sidebar sombre mais habillage « Bande » (bas libre) : noir sur la bande claire", () => {
		const darkNoBottomDecor = { sidebarTheme: athensLike.sidebarTheme };
		expect(mention(renderSignature(darkNoBottomDecor, "band"))).toBe("#1d1d1b");
	});
});
