import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PromoCodeField } from "../../../src/features/billing/PromoCodeField";
import { formatEuros, PromoPrice } from "../../../src/features/billing/PromoPrice";

// Intl insère des espaces insécables : on compare sans espaces.
const flat = (html: string) => html.replace(/<[^>]+>/g, "|").replace(/[\s  ]+/g, "");

describe("PromoPrice", () => {
	it("sans remise : un seul prix, rien de barré", () => {
		const html = renderToStaticMarkup(
			createElement(PromoPrice, { listPriceCents: 1000, finalPriceCents: 1000 }),
		);
		expect(html).not.toMatch(/<s[ >]/);
		expect(flat(html)).toContain(flat(formatEuros(1000)));
	});

	it("avec remise : prix catalogue barré, prix promo et libellé", () => {
		const html = renderToStaticMarkup(
			createElement(PromoPrice, {
				listPriceCents: 1000,
				finalPriceCents: 800,
				promotionName: "Soldes",
			}),
		);
		expect(html).toMatch(/<s[^>]*>/);
		expect(flat(html)).toContain(flat(formatEuros(1000)));
		expect(flat(html)).toContain(flat(formatEuros(800)));
		expect(html).toContain("Soldes");
	});

	it("n'affiche jamais un prix promo supérieur au catalogue comme une remise", () => {
		const html = renderToStaticMarkup(
			createElement(PromoPrice, { listPriceCents: 500, finalPriceCents: 900 }),
		);
		expect(html).not.toMatch(/<s[ >]/);
	});
});

describe("PromoCodeField", () => {
	const base = { appliedCode: null, onApply: () => undefined };

	it("bouton Appliquer désactivé tant que rien n'est saisi, pas de Retirer", () => {
		const html = renderToStaticMarkup(createElement(PromoCodeField, base));
		expect(html).toContain('aria-label="Code promo"');
		expect(html).toMatch(/<button[^>]*disabled[^>]*>/);
		expect(html).not.toContain("Retirer");
	});

	it("propose Retirer quand un code est appliqué", () => {
		const html = renderToStaticMarkup(
			createElement(PromoCodeField, { ...base, appliedCode: "WELCOME10" }),
		);
		expect(html).toContain("Retirer");
	});

	it("affiche l'erreur serveur, qui masque le message d'info", () => {
		const html = renderToStaticMarkup(
			createElement(PromoCodeField, {
				...base,
				error: "Code promo invalide ou expiré",
				info: "info",
			}),
		);
		expect(html).toContain("Code promo invalide ou expiré");
		expect(html).not.toContain(">info<");
	});

	it("affiche l'info quand il n'y a pas d'erreur", () => {
		const html = renderToStaticMarkup(
			createElement(PromoCodeField, { ...base, info: "déjà mieux" }),
		);
		expect(html).toContain("déjà mieux");
	});
});
