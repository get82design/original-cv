import type { JWT } from "next-auth/jwt";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../lib/prismaTest";
import { authOptions } from "../../server/auth";
import {
	fetchGithubProfile,
	oauthVerifiedEmail,
	pickVerifiedGithubEmail,
} from "../../server/oauthEmail";
import { userService } from "../../src/services/user/userService";
import { createTestUser } from "../utils/create-test-user";

const EMAIL = "victime@test.com";

const register = () =>
	userService.register({ email: EMAIL, password: "motdepasse-tiers", name: "Tiers" });

const googleSignIn = (email: string, verified = true, providerAccountId = "google-1") =>
	authOptions.callbacks?.signIn?.({
		user: { id: providerAccountId, email },
		account: { type: "oauth", provider: "google", providerAccountId },
		profile: { email, email_verified: verified },
	} as never);

const openToken = (userId: string, extra: object = {}) =>
	authOptions.callbacks?.jwt?.({
		token: {} as JWT,
		user: { id: userId, ...extra },
	} as never) as Promise<JWT>;

const refresh = (token: JWT) =>
	authOptions.callbacks?.jwt?.({ token: { ...token } } as never) as Promise<JWT>;

const linkAccount = (userId: string, provider: string, providerAccountId: string) =>
	prismaTest.account.create({
		data: { userId, type: "oauth", provider, providerAccountId },
	});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

describe("rattachement Google / GitHub à un compte existant", () => {
	it("retire les accès créés avant la preuve de propriété de l'email", async () => {
		const user = await register();
		await linkAccount(user.id, "github", "github-du-tiers");
		const intruder = await openToken(user.id);
		expect((await refresh(intruder)).deleted).toBe(false);

		expect(await googleSignIn(EMAIL)).toBe(true);

		const after = await prismaTest.user.findUniqueOrThrow({
			where: { id: user.id },
			include: { accounts: true },
		});
		expect(after.password).toBeNull();
		expect(after.emailVerified).not.toBeNull();
		expect(after.accounts).toHaveLength(0);
		expect((await refresh(intruder)).deleted).toBe(true);
		expect((await refresh(await openToken(user.id))).deleted).toBe(false);
	});

	it("email déjà prouvé : mot de passe et comptes rattachés conservés", async () => {
		const user = await register();
		await prismaTest.user.update({
			where: { id: user.id },
			data: { emailVerified: new Date() },
		});
		await linkAccount(user.id, "github", "github-1");

		expect(await googleSignIn(EMAIL)).toBe(true);

		const after = await prismaTest.user.findUniqueOrThrow({
			where: { id: user.id },
			include: { accounts: true },
		});
		expect(after.password).not.toBeNull();
		expect(after.accounts).toHaveLength(1);
	});

	it("refuse un email non vérifié par le fournisseur, sans toucher au compte", async () => {
		const user = await register();
		expect(await googleSignIn(EMAIL, false)).toBe("/login?error=EmailNotVerified");
		const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(after.password).not.toBeNull();
	});

	it("compte fournisseur déjà rattaché : connexion acceptée, rien n'est retiré", async () => {
		const user = await register();
		await linkAccount(user.id, "google", "google-1");
		expect(await googleSignIn(EMAIL, false)).toBe(true);
		const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(after.password).not.toBeNull();
	});

	it("compte créé par Google : email marqué vérifié", async () => {
		const user = await createTestUser();
		await authOptions.events?.createUser?.({ user } as never);
		const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(after.emailVerified).not.toBeNull();
	});
});

describe("message « mot de passe retiré »", () => {
	/** Une connexion complète : NextAuth passe le même `profile` à `signIn` puis à `jwt`. */
	async function connect(userId: string) {
		const profile = { email: EMAIL, email_verified: true };
		const account = { type: "oauth", provider: "google", providerAccountId: "google-1" };
		const user = { id: userId, email: EMAIL };
		await authOptions.callbacks?.signIn?.({ user, account, profile } as never);
		return (await authOptions.callbacks?.jwt?.({
			token: {},
			user,
			account,
			profile,
		} as never)) as JWT;
	}
	const notice = async (token: JWT) => {
		const session = await authOptions.callbacks?.session?.({
			session: { user: { id: "" }, expires: "" },
			token,
		} as never);
		return (session as { passwordRemoved?: boolean }).passwordRemoved;
	};

	it("signalé jusqu'à la fermeture du message, puis plus jamais", async () => {
		const user = await register();
		const token = await connect(user.id);
		expect(await notice(token)).toBe(true);
		expect(await notice(await refresh(token))).toBe(true);

		const seen = (await authOptions.callbacks?.jwt?.({
			token: { ...token },
			trigger: "update",
			session: { passwordRemoved: false },
		} as never)) as JWT;
		expect(seen.deleted).toBe(false);
		expect(await notice(seen)).toBeUndefined();
		expect(await notice(await connect(user.id))).toBeUndefined();
	});

	it("rien à signaler pour un compte sans mot de passe", async () => {
		const user = await register();
		await prismaTest.user.update({ where: { id: user.id }, data: { password: null } });
		expect(await notice(await connect(user.id))).toBeUndefined();
	});
});

describe("email garanti par le fournisseur", () => {
	const mail = (email: string, primary: boolean, verified: boolean) => ({
		email,
		primary,
		verified,
	});

	it("GitHub : seulement une adresse vérifiée, la publique puis la principale", () => {
		expect(pickVerifiedGithubEmail(null, [mail("a@t.fr", true, false)])).toBeNull();
		expect(
			pickVerifiedGithubEmail(null, [mail("a@t.fr", true, false), mail("b@t.fr", false, true)]),
		).toBe("b@t.fr");
		expect(
			pickVerifiedGithubEmail("B@t.fr", [mail("a@t.fr", true, true), mail("b@t.fr", false, true)]),
		).toBe("b@t.fr");
		expect(
			pickVerifiedGithubEmail(null, [mail("b@t.fr", false, true), mail("a@t.fr", true, true)]),
		).toBe("a@t.fr");
	});

	it("GitHub : le profil ne reprend pas une adresse principale non vérifiée", async () => {
		vi.stubGlobal("fetch", async (url: string) =>
			Response.json(
				url.endsWith("/emails") ? [mail(EMAIL, true, false)] : { id: 1, login: "x", email: null },
			),
		);
		const profile = await fetchGithubProfile({ tokens: { access_token: "t" } });
		expect(profile.email).toBeNull();
		expect(oauthVerifiedEmail("github", profile)).toBeNull();
	});

	it("Google : exige email_verified", () => {
		expect(oauthVerifiedEmail("google", { email: EMAIL } as never)).toBeNull();
		expect(oauthVerifiedEmail("google", { email: EMAIL, email_verified: true } as never)).toBe(
			EMAIL,
		);
	});
});

describe("« Se souvenir de moi »", () => {
	it("décoché : session finie après 24 h ; coché : toujours ouverte", async () => {
		const user = await createTestUser();
		const short = await openToken(user.id, { remember: false });
		const long = await openToken(user.id, { remember: true });
		expect((await refresh(short)).deleted).toBe(false);

		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 25 * 60 * 60 * 1000 });
		expect((await refresh(short)).deleted).toBe(true);
		expect((await refresh(long)).deleted).toBe(false);
	});
});

describe("casse de l'email", () => {
	it("compte créé avec des majuscules : retrouvé quelle que soit la casse, doublon refusé", async () => {
		const user = await userService.register({
			email: "Camille.Test@Test.com",
			password: "motdepasse",
		});
		expect(user.email).toBe("camille.test@test.com");
		expect((await userService.findByEmail(" CAMILLE.test@test.com "))?.id).toBe(user.id);
		await expect(
			userService.register({ email: "camille.TEST@test.com", password: "motdepasse" }),
		).rejects.toThrow("déjà utilisé");
		await userService.requestPasswordReset("Camille.Test@Test.com");
		expect(await prismaTest.passwordResetToken.count({ where: { email: user.email } })).toBe(1);
	});
});
