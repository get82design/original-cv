import { describe, expect, it } from "vitest";
import {
	hasIdentityError,
	profileErrorMessage,
	profilePayloadError,
} from "../../../src/features/profile/form/profileErrorMessage";
import { validationSchema } from "../../../src/features/profile/form/validation-schema";

describe("profileErrorMessage", () => {
	it("nomme les champs refusés, dans l'ordre de la page", () => {
		expect(profileErrorMessage({ experiences: [{}], lastName: {}, firstName: {} })).toBe(
			"À compléter ou corriger : Prénom, Nom, Expériences.",
		);
	});

	it("reste compréhensible pour un champ inconnu", () => {
		expect(profileErrorMessage({ inconnu: {} })).toBe(
			"Certains champs sont à compléter ou corriger.",
		);
	});

	it("connaît tous les champs validés par le formulaire", () => {
		for (const field of Object.keys(validationSchema.shape)) {
			expect([field, profileErrorMessage({ [field]: {} })]).not.toContain(
				"Certains champs sont à compléter ou corriger.",
			);
		}
	});
});

describe("profilePayloadError", () => {
	const valid = { firstName: "Ada", lastName: "Lovelace", email: null };

	it("profil valide : rien à signaler", () => {
		expect(profilePayloadError(valid)).toBeNull();
	});

	it("nomme une fois chaque champ que le serveur refuserait", () => {
		const experience = { clientKey: "a", content: { title: "Dev", start: "pas une date" } };
		expect(
			profilePayloadError({ ...valid, email: "abc", experiences: [experience, experience] }),
		).toBe("À compléter ou corriger : Email, Expériences.");
	});
});

describe("hasIdentityError", () => {
	it("distingue la carte d'identité des autres sections", () => {
		expect(hasIdentityError({ firstName: {} })).toBe(true);
		expect(hasIdentityError({ experiences: [{}] })).toBe(false);
	});
});
