import { TRPCClientError } from "@trpc/client";

/** Refus de validation Zod : tRPC envoie la liste des erreurs en JSON, illisible pour l'utilisateur. */
function isZodIssues(msg: string): boolean {
	if (!msg.startsWith("[")) return false;
	try {
		const issues: unknown = JSON.parse(msg);
		return Array.isArray(issues) && issues.every((i) => typeof i?.code === "string" && "path" in i);
	} catch {
		return false;
	}
}

/** Message utilisateur depuis une erreur tRPC / Error. */
export function getClientErrorMessage(err: unknown, fallback = "Une erreur est survenue."): string {
	if (err instanceof TRPCClientError) {
		const msg = err.message?.trim();
		if (msg && isZodIssues(msg)) return "Certaines informations saisies ne sont pas valides.";
		// Erreur Prisma brute (« Invalid `…create()` invocation… ») : en anglais, avec du code.
		if (msg && /^Invalid `[^`]+` invocation/.test(msg)) {
			return "Une erreur technique est survenue. Réessayez dans un instant.";
		}
		if (msg) return msg;
	}
	if (err instanceof Error) {
		const msg = err.message?.trim();
		if (msg) return msg;
	}
	return fallback;
}

export function isTrpcCode(err: unknown, code: string): boolean {
	return (
		err instanceof TRPCClientError &&
		(err.data as { code?: string } | null | undefined)?.code === code
	);
}

export function isTooManyRequestsError(err: unknown): boolean {
	return isTrpcCode(err, "TOO_MANY_REQUESTS");
}
