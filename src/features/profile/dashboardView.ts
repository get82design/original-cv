import type { DashboardNextActionKind } from "@/services/user/dashboardLogic";
import { PROFILE_INFORMATIONS_PATH } from "./profileRoutes";

export type NextActionView = {
	title: string;
	description: string;
	label: string;
	href: string;
};

type NextActionContext = {
	percent: number;
	missing: string[];
	/** Premier CV de la liste, pour rediriger vers l'éditeur (comparaison à une annonce). */
	firstCvId: string | null;
};

/** Texte et lien du bouton de la carte « Prochaine étape ». */
export function nextActionView(
	kind: DashboardNextActionKind,
	{ percent, missing, firstCvId }: NextActionContext,
): NextActionView {
	switch (kind) {
		case "CREATE_PROFILE":
			return {
				title: "Créez votre profil",
				description:
					"Renseignez votre nom et vos informations : elles serviront de base à tous vos CV.",
				label: "Créer mon profil",
				href: PROFILE_INFORMATIONS_PATH,
			};
		case "COMPLETE_PROFILE":
			return {
				title: `Complétez votre profil (${percent} %)`,
				description:
					missing.length > 0
						? `Il manque encore : ${missing.join(", ").toLowerCase()}.`
						: "Quelques informations de plus rendront vos CV plus convaincants.",
				label: "Compléter mon profil",
				href: PROFILE_INFORMATIONS_PATH,
			};
		case "CREATE_CV":
			return {
				title: "Créez votre premier CV",
				description: "Choisissez un modèle, votre profil le remplit pour vous.",
				label: "Choisir un modèle",
				href: "/modeles",
			};
		case "DOWNLOAD_CV":
			return {
				title: "Téléchargez votre CV",
				description: "Votre CV est prêt : exportez-le en PDF depuis « Vos CVs ».",
				label: "Voir mes CVs",
				href: "#vos-cvs",
			};
		case "MATCH_JOB":
			return {
				title: "Comparez votre CV à une annonce",
				description: "L'assistant IA repère les écarts entre votre CV et l'offre visée.",
				label: firstCvId ? "Ouvrir mon CV" : "Voir mes CVs",
				href: firstCvId ? `/cv/${firstCvId}` : "#vos-cvs",
			};
	}
}

/** Date courte et lisible (« 12 oct. », avec l'année si ce n'est pas l'année en cours). */
export function formatActivityDate(date: Date, now: Date = new Date()): string {
	return new Intl.DateTimeFormat("fr-FR", {
		day: "numeric",
		month: "short",
		...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
	}).format(date);
}
