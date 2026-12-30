import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { compare } from "bcrypt";
import type { GetServerSidePropsContext, NextApiRequest, NextApiResponse } from "next";
import { getServerSession, type NextAuthOptions, type Profile } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import type { PlanRole, UserRole } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";
import { userService } from "../src/services/user/userService";
import { fetchGithubProfile, oauthVerifiedEmail } from "./oauthEmail";

/** Session sans « Se souvenir de moi » ; avec, elle dure 30 jours (défaut de NextAuth). */
const SHORT_SESSION_MS = 24 * 60 * 60 * 1000;

/**
 * Connexions en cours qui viennent de retirer un mot de passe. NextAuth passe le même objet
 * `profile` aux callbacks `signIn` puis `jwt` d'une connexion : il sert de clé entre les deux.
 */
const passwordRemovedProfiles = new WeakSet<Profile>();

export const authOptions: NextAuthOptions = {
	adapter: PrismaAdapter(prisma),
	providers: [
		CredentialsProvider({
			name: "Credentials",
			credentials: {
				email: {
					label: "Email",
					type: "email",
				},
				password: {
					label: "Password",
					type: "password",
				},
				/** « false » : session courte. Absent (après l'inscription) : session normale. */
				remember: { type: "text" },
			},

			async authorize(credentials) {
				if (!credentials?.email || !credentials?.password) {
					return null;
				}

				const user = await userService.findByEmail(credentials.email);

				if (!user) {
					return null;
				}

				if (!user.password) {
					return null;
				}

				if (!user.isActive) {
					return null;
				}

				const isValidPassword = await compare(credentials.password, user.password);

				if (!isValidPassword) {
					return null;
				}

				await prisma.user.update({
					where: { id: user.id },
					data: { lastLoginAt: new Date() },
				});

				return {
					id: user.id,
					email: user.email,
					name: user.name,
					image: user.image,
					plan: user.plan,
					role: user.role,
					remember: credentials.remember !== "false",
				};
			},
		}),
		GoogleProvider({
			clientId: process.env.GOOGLE_CLIENT_ID!,
			clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
			allowDangerousEmailAccountLinking: true,
		}),
		GitHubProvider({
			clientId: process.env.GITHUB_CLIENT_ID!,
			clientSecret: process.env.GITHUB_CLIENT_SECRET!,
			allowDangerousEmailAccountLinking: true,
			authorization: { params: { scope: "read:user user:email" } },
			userinfo: { url: "https://api.github.com/user", request: fetchGithubProfile },
		}),
	],

	session: {
		strategy: "jwt",
	},

	events: {
		/** Compte créé par Google ou GitHub : son email est déjà vérifié (callback `signIn`). */
		async createUser({ user }) {
			if (user.email) await userService.claimVerifiedEmail(user.email);
		},

		async signIn({ user }) {
			if (!user.id) return;
			// Couvre OAuth (Google / GitHub) ; Credentials a déjà maj lastLoginAt.
			// Connexion pendant le délai de grâce = réactivation du compte (annule la suppression).
			await prisma.user.update({
				where: { id: user.id },
				data: { lastLoginAt: new Date() },
			});
			await userService.restoreAccount(user.id);
		},
	},

	callbacks: {
		/** Compte désactivé : refuse aussi Google et GitHub (`authorize` couvre le mot de passe). */
		async signIn({ user, account, profile }) {
			if (await userService.isAccountDisabled(user)) return "/login?error=AccountDisabled";
			if (account?.type !== "oauth") return true;
			const { allowed, passwordRemoved } = await userService.prepareOAuthSignIn({
				provider: account.provider,
				providerAccountId: account.providerAccountId,
				verifiedEmail: oauthVerifiedEmail(account.provider, profile),
			});
			if (passwordRemoved && profile) passwordRemovedProfiles.add(profile);
			return allowed || "/login?error=EmailNotVerified";
		},

		async jwt({ token, user, profile, trigger, session }) {
			if (user?.id) {
				token.id = user.id;
				token.deleted = false;
				token.passwordRemoved = !!profile && passwordRemovedProfiles.has(profile);
				const dbUser = await prisma.user.findUnique({
					where: { id: user.id },
					select: { plan: true, role: true, emailVerified: true },
				});
				token.emailVerifiedAt = dbUser?.emailVerified?.getTime() ?? null;
				token.expiresAt = user.remember === false ? Date.now() + SHORT_SESSION_MS : null;
				token.plan = dbUser?.plan ?? "FREE";
				token.role = dbUser?.role ?? "USER";
			}
			if (trigger === "update" && session?.passwordRemoved === false) token.passwordRemoved = false;
			// Compte désactivé, en cours de suppression ou purgé : les sessions déjà ouvertes, ex. sur un autre
			// appareil, sont neutralisées sans attendre l'expiration du JWT. De même si l'email a été
			// vérifié depuis (session d'avant la preuve de propriété) ou si la session courte est finie.
			if (token.id && !user) {
				const status = await prisma.user.findUnique({
					where: { id: token.id },
					select: { deletedAt: true, isActive: true, emailVerified: true },
				});
				token.deleted =
					!status ||
					status.deletedAt !== null ||
					!status.isActive ||
					(status.emailVerified?.getTime() ?? null) !== (token.emailVerifiedAt ?? null) ||
					(token.expiresAt != null && token.expiresAt <= Date.now());
			}
			return token;
		},

		async session({ session, token }) {
			if (session.user && token.deleted) {
				// id vide : refusé par `protectedProcedure` (UNAUTHORIZED)
				session.user.id = "";
				return session;
			}
			if (session.user) {
				session.user.id = token.id as string;
				session.user.plan = token.plan as PlanRole;
				session.user.role = (token.role as UserRole) ?? "USER";
				if (token.passwordRemoved) session.passwordRemoved = true;
			}

			return session;
		},
	},

	pages: {
		signIn: "/login",
	},
};

export function getServerAuthSession(
	...args:
		| [GetServerSidePropsContext["req"], GetServerSidePropsContext["res"]]
		| [NextApiRequest, NextApiResponse]
) {
	return getServerSession(...args, authOptions);
}
