import type { Profile, TokenSet } from "next-auth";

type GithubEmail = { email: string; primary: boolean; verified: boolean };

/** Email public s'il est vérifié, sinon l'adresse principale vérifiée, sinon une autre vérifiée. */
export function pickVerifiedGithubEmail(
	publicEmail: string | null | undefined,
	emails: GithubEmail[],
): string | null {
	const verified = emails.filter((e) => e.verified);
	const isPublic = (e: GithubEmail) => e.email.toLowerCase() === publicEmail?.toLowerCase();
	const picked = verified.find(isPublic) ?? verified.find((e) => e.primary) ?? verified[0];
	return picked?.email ?? null;
}

/**
 * Profil GitHub dont l'email est toujours vérifié (`null` sinon). Par défaut, NextAuth prend
 * l'adresse principale même non vérifiée : elle suffirait à entrer dans le compte d'un autre.
 */
export async function fetchGithubProfile({ tokens }: { tokens: TokenSet }): Promise<Profile> {
	const get = async (path: string) => {
		const res = await fetch(`https://api.github.com${path}`, {
			headers: { Authorization: `Bearer ${tokens.access_token}` },
		});
		if (!res.ok) throw new Error(`GitHub ${path} : ${res.status}`);
		return res.json();
	};
	const [profile, emails] = await Promise.all([get("/user"), get("/user/emails")]);
	return { ...profile, email: pickVerifiedGithubEmail(profile.email, emails) };
}

/** Email garanti par le fournisseur, ou `null`. GitHub : déjà filtré par `fetchGithubProfile`. */
export function oauthVerifiedEmail(provider: string, profile: Profile | undefined): string | null {
	if (!profile?.email) return null;
	if (provider === "github") return profile.email;
	return (profile as { email_verified?: boolean }).email_verified === true ? profile.email : null;
}
