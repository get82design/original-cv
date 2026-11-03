import { describe, expect, it } from "vitest";

import {
	changeNameSection,
	changeNameSelectInput,
} from "../../../src/features/cv-editor/utils/changeName";

describe("changeNameSelectInput", () => {
	it("réglages de titre de section → libellé du champ « title »", () => {
		expect(changeNameSelectInput("datas.experience.settings.title")).toBe("Titre");
	});

	it("réglage d'un champ d'item : ignore settings et index, garde le dernier champ", () => {
		expect(changeNameSelectInput("datas.experience.content.0.content.settings.company")).toBe(
			"Entreprise",
		);
		expect(changeNameSelectInput("datas.experience.content.12.content.settings.location")).toBe(
			"Lieu",
		);
	});

	it("surcharge par section : le même champ « title » a un libellé propre", () => {
		expect(changeNameSelectInput("datas.experience.content.0.content.title")).toBe(
			"Intitulé du poste",
		);
		expect(changeNameSelectInput("datas.expertise.content.0.content.title")).toBe("Nom");
		expect(changeNameSelectInput("datas.formation.content.0.content.title")).toBe(
			"Nom de la formation",
		);
		expect(changeNameSelectInput("datas.certification.content.0.content.title")).toBe(
			"Nom de la certification",
		);
		expect(changeNameSelectInput("datas.prize.content.0.content.title")).toBe("Nom du prix");
		expect(changeNameSelectInput("datas.publication.content.0.content.title")).toBe(
			"Nom de la publication",
		);
		expect(changeNameSelectInput("datas.achievement.content.0.content.title")).toBe(
			"Nom de la réalisation",
		);
		expect(changeNameSelectInput("datas.volunteering.content.0.content.title")).toBe(
			"Nom du bénévolat",
		);
	});

	it("sections sans surcharge : retombe sur le libellé générique du champ", () => {
		expect(changeNameSelectInput("datas.project.content.0.content.title")).toBe("Titre");
	});

	it("surcharges « header.content » et « description.content »", () => {
		expect(changeNameSelectInput("datas.header.content")).toBe("Coordonnées");
		expect(changeNameSelectInput("datas.description.content")).toBe("Description");
	});

	it("la surcharge ne s'applique pas à un autre segment du chemin", () => {
		// « settings » est retiré : experience.content.title n'est pas atteint ici
		expect(changeNameSelectInput("datas.experience.settings.title")).not.toBe("Intitulé du poste");
	});

	it.each([
		["subTitle", "Poste recherché"],
		["email", "Email"],
		["periode", "Période"],
		["organismeFormation", "Organisme de formation"],
		["organismeCertification", "Organisme de certification"],
		["socialNetwork", "Réseau social"],
		["username", "Nom d'utilisateur"],
		["technology", "Technologie"],
		["domaine", "Domaine"],
		["missions", "Liste de missions"],
		["citation", "Citation"],
	])("libellé du champ %s", (field, label) => {
		expect(changeNameSelectInput(`datas.x.content.0.content.settings.${field}`)).toBe(label);
	});

	it("champ inconnu : retombe sur son nom brut", () => {
		expect(changeNameSelectInput("datas.experience.content.0.content.settings.inconnu")).toBe(
			"inconnu",
		);
	});

	it("fusionne les segments consécutifs identiques", () => {
		// …content.content.title → experience.content.title (surcharge retrouvée)
		expect(changeNameSelectInput("datas.experience.content.content.title")).toBe(
			"Intitulé du poste",
		);
	});

	it("chemin sans préfixe « datas. » : traité tel quel", () => {
		expect(changeNameSelectInput("experience.content.title")).toBe("Intitulé du poste");
		expect(changeNameSelectInput("email")).toBe("Email");
	});

	it("chemin vide : chaîne vide, sans erreur", () => {
		expect(changeNameSelectInput("")).toBe("");
	});

	it("chemin dont tous les segments sont ignorés : renvoie le chemin brut", () => {
		expect(changeNameSelectInput("datas.settings")).toBe("datas.settings");
		expect(changeNameSelectInput("datas.0")).toBe("datas.0");
	});
});

describe("changeNameSection", () => {
	it.each([
		["section-header", "En-tête"],
		["section-description", "Présentation"],
		["section-experience", "Expérience"],
		["section-education", "Diplôme"],
		["section-skill", "Skills"],
		["section-language", "Langues"],
		["section-project", "Projets"],
		["section-socialMedia", "Réseaux sociaux"],
		["section-stat", "En nombres"],
		["section-volunteering", "Bénévolat"],
		["section-competence", "Compétences"],
		["section-tag", "Tags"],
	])("%s → %s", (id, label) => {
		expect(changeNameSection(id)).toBe(label);
	});

	it("accepte aussi un type sans préfixe", () => {
		expect(changeNameSection("experience")).toBe("Expérience");
	});

	it("type inconnu : renvoie le type sans préfixe", () => {
		expect(changeNameSection("section-inconnu")).toBe("inconnu");
		expect(changeNameSection("inconnu")).toBe("inconnu");
	});

	it("ne retire que le premier préfixe « section- »", () => {
		expect(changeNameSection("section-section-experience")).toBe("section-experience");
	});

	it("le préfixe n'est retiré qu'en début de chaîne", () => {
		expect(changeNameSection("x-section-experience")).toBe("x-section-experience");
	});
});
