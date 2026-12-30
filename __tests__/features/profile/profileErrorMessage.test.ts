import { describe, expect, it } from "vitest";
import {
	hasIdentityError,
	profileErrorMessage,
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

describe("hasIdentityError", () => {
	it("distingue la carte d'identité des autres sections", () => {
		expect(hasIdentityError({ firstName: {} })).toBe(true);
		expect(hasIdentityError({ experiences: [{}] })).toBe(false);
	});
});
