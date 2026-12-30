import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";
import { compare } from "bcrypt";
import { userService } from "../src/services/user/userService";
import type { PlanRole, UserRole } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";
import type { GetServerSidePropsContext, NextApiRequest, NextApiResponse } from "next";
import { PrismaAdapter } from "@next-auth/prisma-adapter";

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
		}),
	],

	session: {
		strategy: "jwt",
	},

	events: {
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
		async signIn({ user }) {
			return (await userService.isAccountDisabled(user)) ? "/login?error=AccountDisabled" : true;
		},

		async jwt({ token, user }) {
			if (user?.id) {
				token.id = user.id;
				token.deleted = false;
				const dbUser = await prisma.user.findUnique({
					where: { id: user.id },
					select: { plan: true, role: true },
				});
				token.plan = dbUser?.plan ?? "FREE";
				token.role = dbUser?.role ?? "USER";
			}
			// Compte désactivé, en cours de suppression ou purgé : les sessions déjà ouvertes, ex. sur un autre
			// appareil, sont neutralisées sans attendre l'expiration du JWT.
			if (token.id && !user) {
				const status = await prisma.user.findUnique({
					where: { id: token.id },
					select: { deletedAt: true, isActive: true },
				});
				token.deleted = !status || status.deletedAt !== null || !status.isActive;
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
