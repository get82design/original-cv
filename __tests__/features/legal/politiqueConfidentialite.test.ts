import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACCOUNT_GRACE_DAYS } from "@/services/user/deleteAccount.constants";
import PolitiqueConfidentialitePage from "../../../pages/politique-de-confidentialite";

const text = renderToStaticMarkup(createElement(PolitiqueConfidentialitePage))
	.replace(/<[^>]+>/g, " ")
	.replace(/\s+/g, " ");

describe("politique de confidentialité", () => {
	it("annonce le vrai délai de suppression du compte", () => {
		expect(text).toContain(`au bout de ${ACCOUNT_GRACE_DAYS} jours`);
		expect(text).not.toMatch(/suppression\s+immédiate/);
	});

	it("présente l'export comme disponible", () => {
		expect(text).toContain("Télécharger mes données");
		expect(text).not.toContain("prévu ultérieurement");
	});

	it.each(["Stripe", "Browserless", "Resend", "Cloudflare", "Gemini", "France Travail", "GitHub"])(
		"nomme %s",
		(name) => {
			expect(text).toContain(name);
		},
	);

	it("couvre les PDF, les achats sans compte et les rétractations", () => {
		expect(text).toContain("dernier PDF généré");
		expect(text).toContain("PDF acheté sans compte");
		expect(text).toContain("Demandes de rétractation");
	});
});
