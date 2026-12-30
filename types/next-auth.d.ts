import { DefaultSession } from "next-auth";
import { PlanRole, UserRole } from "../generated/prisma/enums";

declare module "next-auth" {
	interface Session {
		/** La connexion Google ou GitHub a retiré l'ancien mot de passe : message à afficher une fois. */
		passwordRemoved?: boolean;
		user: {
			id: string;
			plan: PlanRole;
			role: UserRole;
		} & DefaultSession["user"];
	}

	interface User {
		id: string;
		plan: PlanRole;
		role: UserRole;
		/** `false` : session courte (« Se souvenir de moi » décoché). */
		remember?: boolean;
	}
}

declare module "next-auth/jwt" {
	interface JWT {
		id: string;
		plan: PlanRole;
		role: UserRole;
		/** Compte supprimé / en attente de purge : session neutralisée. */
		deleted?: boolean;
		/** `User.emailVerified` (ms) à la connexion ; un écart avec la base neutralise la session. */
		emailVerifiedAt?: number | null;
		/** Fin d'une session courte (ms) ; `null` = durée normale. */
		expiresAt?: number | null;
		/** Voir `Session.passwordRemoved` ; remis à `false` quand le message est fermé. */
		passwordRemoved?: boolean;
	}
}
