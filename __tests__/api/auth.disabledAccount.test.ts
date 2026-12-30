import type { JWT } from "next-auth/jwt";
import { describe, expect, it } from "vitest";
import { prismaTest } from "../../lib/prismaTest";
import { authOptions } from "../../server/auth";
import { createTestUser } from "../utils/create-test-user";

const signIn = (user: { id: string; email?: string | null }) =>
	authOptions.callbacks?.signIn?.({ user, account: null } as never);

/** Session déjà ouverte : NextAuth rappelle `jwt` sans `user`, puis `session`. */
async function openSessionId(userId: string) {
	const token = await authOptions.callbacks?.jwt?.({ token: { id: userId } as JWT } as never);
	const session = await authOptions.callbacks?.session?.({
		session: { user: { id: "" }, expires: "" },
		token,
	} as never);
	return (session?.user as { id?: string } | undefined)?.id;
}

const disable = (id: string, isActive = false) =>
	prismaTest.user.update({ where: { id }, data: { isActive } });

describe("compte désactivé", () => {
	it("refuse la connexion, y compris une première liaison Google ou GitHub par email", async () => {
		const user = await createTestUser();
		expect(await signIn({ id: user.id, email: user.email })).toBe(true);

		await disable(user.id);
		expect(await signIn({ id: user.id })).toBe("/login?error=AccountDisabled");
		expect(await signIn({ id: "id-google", email: user.email })).toBe(
			"/login?error=AccountDisabled",
		);
	});

	it("laisse passer un nouvel utilisateur", async () => {
		expect(await signIn({ id: "id-google", email: "nouveau@test.com" })).toBe(true);
	});

	it("neutralise une session ouverte, puis la rétablit à la réactivation", async () => {
		const user = await createTestUser();
		expect(await openSessionId(user.id)).toBe(user.id);
		await disable(user.id);
		expect(await openSessionId(user.id)).toBe("");
		await disable(user.id, true);
		expect(await openSessionId(user.id)).toBe(user.id);
	});
});
