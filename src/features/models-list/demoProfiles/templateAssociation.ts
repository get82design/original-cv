import { TEMPLATE_STYLE_BY_NAME } from "../../../../prisma/seedDatas/cv-template/templateStyleCategories";
import { DEFAULT_DEMO_PROFILE_ID } from "./index";

/**
 * Profil exemple montré pour chaque template seedé : nom du template **en minuscules** → id du profil.
 * Table figée à la main : ajouter/retirer un template ne change jamais l’association des autres.
 * Tout nouveau template seedé doit y être ajouté (un test le vérifie).
 */
export const DEMO_PROFILE_BY_TEMPLATE: Readonly<Record<string, string>> = {
	accra: "lucas-fontaine",
	amsterdam: "sarah-benali",
	antwerp: "lucas-fontaine",
	athens: "thomas-mercier",
	austin: "thomas-mercier",
	barcelona: "lucas-fontaine",
	berlin: "clara-delorme",
	bilbao: "sarah-benali",
	bogota: "sarah-benali",
	bordeaux: "lucas-fontaine",
	bruges: "thomas-mercier",
	brussels: "clara-delorme",
	budapest: "sarah-benali",
	chicago: "thomas-mercier",
	cologne: "clara-delorme",
	copenhagen: "ines-marchand",
	denver: "clara-delorme",
	dublin: "sarah-benali",
	eindhoven: "ines-marchand",
	florence: "lucas-fontaine",
	frankfurt: "ines-marchand",
	geneva: "ines-marchand",
	genoa: "lucas-fontaine",
	ghent: "thomas-mercier",
	glasgow: "ines-marchand",
	hamburg: "clara-delorme",
	helsinki: "thomas-mercier",
	krakow: "ines-marchand",
	kyoto: "ines-marchand",
	lima: "sarah-benali",
	lisbon: "clara-delorme",
	lyon: "sarah-benali",
	madrid: "lucas-fontaine",
	milan: "lucas-fontaine",
	munich: "thomas-mercier",
	nairobi: "sarah-benali",
	naples: "clara-delorme",
	nara: "clara-delorme",
	oslo: "thomas-mercier",
	oxford: "ines-marchand",
	portland: "thomas-mercier",
	porto: "sarah-benali",
	prague: "clara-delorme",
	quito: "thomas-mercier",
	reykjavik: "ines-marchand",
	rome: "lucas-fontaine",
	rotterdam: "thomas-mercier",
	santiago: "clara-delorme",
	seattle: "sarah-benali",
	seoul: "lucas-fontaine",
	seville: "ines-marchand",
	shenzhen: "sarah-benali",
	singapore: "clara-delorme",
	stockholm: "clara-delorme",
	tallinn: "lucas-fontaine",
	tokyo: "sarah-benali",
	toronto: "sarah-benali",
	valencia: "clara-delorme",
	venice: "ines-marchand",
	vienna: "lucas-fontaine",
	zurich: "thomas-mercier",
};

function normalize(name: string): string {
	return name.trim().toLowerCase();
}

/** Noms seedés (casse d’origine, ordre alphabétique) des templates associés à un profil. */
export function templateNamesForDemoProfile(profileId: string): string[] {
	return Object.keys(TEMPLATE_STYLE_BY_NAME)
		.filter((name) => demoProfileIdForTemplate(name) === profileId)
		.sort((a, b) => a.localeCompare(b));
}

/** Id du profil exemple à montrer pour un template (nom seedé, casse libre). */
export function demoProfileIdForTemplate(templateName: string): string {
	return DEMO_PROFILE_BY_TEMPLATE[normalize(templateName)] ?? DEFAULT_DEMO_PROFILE_ID; // hors seed
}
