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
