import { TRPCClientError } from "@trpc/client";
import { describe, expect, it } from "vitest";
import { getClientErrorMessage, isTooManyRequestsError } from "../../src/utils/clientError";

describe("getClientErrorMessage", () => {
	it("lit le message d’un TRPCClientError", () => {
		const err = TRPCClientError.from(new Error("L’assistant est temporairement saturé."));
		Object.assign(err, {
			data: { code: "TOO_MANY_REQUESTS" },
		});
		expect(getClientErrorMessage(err)).toMatch(/saturé/i);
	});

	it("refus de validation Zod : jamais de JSON à l’écran", () => {
		const zod = [{ code: "invalid_format", path: ["email"], message: "Invalid email address" }];
		const err = TRPCClientError.from(new Error(JSON.stringify(zod, null, 2)));
		expect(getClientErrorMessage(err)).toBe("Certaines informations saisies ne sont pas valides.");
		const text = TRPCClientError.from(new Error("[mail] envoi impossible"));
		expect(getClientErrorMessage(text)).toBe("[mail] envoi impossible");
	});

	it("erreur Prisma : ni anglais ni code à l’écran", () => {
		const prisma = "\nInvalid `tx.experience.create()` invocation in\nC:/app/x.ts:1:1\n\nUnique…";
		expect(getClientErrorMessage(TRPCClientError.from(new Error(prisma)))).toMatch(
			/^Une erreur technique/,
		);
	});

	it("lit un Error classique", () => {
		expect(getClientErrorMessage(new Error("boom"))).toBe("boom");
	});

	it("fallback si inconnu", () => {
		expect(getClientErrorMessage(null, "fallback")).toBe("fallback");
	});
});

describe("isTooManyRequestsError", () => {
	it("détecte le code TOO_MANY_REQUESTS", () => {
		const err = TRPCClientError.from(new Error("saturé"));
		Object.assign(err, { data: { code: "TOO_MANY_REQUESTS" } });
		expect(isTooManyRequestsError(err)).toBe(true);
	});

	it("ignore les autres codes", () => {
		const err = TRPCClientError.from(new Error("bad"));
		Object.assign(err, { data: { code: "BAD_REQUEST" } });
		expect(isTooManyRequestsError(err)).toBe(false);
	});
});
