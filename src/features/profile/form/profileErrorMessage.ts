/** Libellés des champs du profil, dans l'ordre de la page. */
const FIELD_LABELS: Record<string, string> = {
	firstName: "Prénom",
	lastName: "Nom",
	email: "Email",
	phone: "N° téléphone",
	location: "Adresse courte",
	birthDate: "Date de naissance",
	drivingLicenses: "Permis de conduire",
	hasVehicle: "Véhiculé",
	photo: "Photo",
	description: "Description",
	philosophy: "Philosophie",
	experiences: "Expériences",
	educations: "Études",
	formations: "Formations",
	skillGroups: "Compétences techniques",
	competenceGroups: "Compétences",
	languages: "Langues",
	strengths: "Atouts",
	stats: "Chiffres clés",
	projects: "Projets",
	publications: "Publications",
	achievements: "Réalisations",
	volunteerings: "Bénévolat",
	expertises: "Expertises",
	certifications: "Certifications",
	socialMedias: "Réseaux sociaux",
	passions: "Passions",
	prizes: "Prix",
	tagGroups: "Tags",
};

/** Champs de la carte d'identité, masqués tant qu'elle n'est pas en édition. */
const IDENTITY_FIELDS = [
	"firstName",
	"lastName",
	"email",
	"phone",
	"location",
	"birthDate",
	"drivingLicenses",
	"hasVehicle",
];

export function hasIdentityError(errors: object): boolean {
	return IDENTITY_FIELDS.some((field) => field in errors);
}

/** Message affiché quand « Enregistrer » est refusé : les erreurs peuvent être hors de l'écran. */
export function profileErrorMessage(errors: object): string {
	const labels = Object.entries(FIELD_LABELS)
		.filter(([field]) => field in errors)
		.map(([, label]) => label);
	return labels.length > 0
		? `À compléter ou corriger : ${labels.join(", ")}.`
		: "Certains champs sont à compléter ou corriger.";
}
