import type { CvFormValues } from "@/services/schemas/cvSave.schema";

type HeaderNames = Partial<
	Pick<NonNullable<NonNullable<CvFormValues["datas"]>["header"]>, "prenom" | "nom" | "title">
>;

/**
 * Nom de la personne dans l’en-tête : prénom + nom, ou le champ unique « Votre nom »
 * (`title`) utilisé par la plupart des modèles. Chaîne vide si rien n’est saisi.
 */
export function cvPersonName(header: HeaderNames | null | undefined): string {
	const prenom = header?.prenom?.trim() ?? "";
	const nom = header?.nom?.trim() ?? "";
	if (prenom && nom) return `${prenom} ${nom}`;
	return header?.title?.trim() ?? "";
}

/** En-têtes à deux champs « Prénom » + « Nom ». Tous les autres affichent le champ unique `title`. */
export const TWO_FIELD_NAME_HEADERS: readonly string[] = [
	"HeaderThree",
	"HeaderFour",
	"HeaderSplitSix",
	"HeaderSplitSeven",
	"HeaderSplitEight",
];

/** Découpe un nom complet : garde le prénom ou le nom déjà connu, sinon le prénom = premier mot. */
function splitName(title: string, prenom: string, nom: string) {
	if (prenom && title.startsWith(`${prenom} `)) {
		return { prenom, nom: title.slice(prenom.length + 1).trim() };
	}
	if (nom && title.endsWith(` ${nom}`)) {
		return { prenom: title.slice(0, -nom.length - 1).trim(), nom };
	}
	const [first = "", ...rest] = title.split(/\s+/);
	return { prenom: first, nom: rest.join(" ") };
}

/**
 * Aligne les deux façons d’écrire le nom (`title` et `prenom` + `nom`) sur celle que le modèle
 * affiche, pour ne pas perdre le nom en changeant de modèle. Un champ affiché vide n’efface rien.
 */
export function syncHeaderName(cv: CvFormValues): CvFormValues {
	const header = cv.datas?.header;
	if (!header) return cv;
	const title = header.title?.trim() ?? "";
	const prenom = header.prenom?.trim() ?? "";
	const nom = header.nom?.trim() ?? "";
	const joined = [prenom, nom].filter(Boolean).join(" ");
	if (title === joined) return cv;

	const headerKey = cv.layoutGeneral?.defaultStyles?.components?.sectionHeader ?? "HeaderOne";
	const twoFieldsShown = TWO_FIELD_NAME_HEADERS.includes(headerKey);
	const useJoined = twoFieldsShown ? joined !== "" : title === "";

	return {
		...cv,
		datas: {
			...cv.datas,
			header: {
				...header,
				...(useJoined ? { title: joined } : splitName(title, prenom, nom)),
			},
		},
	};
}
