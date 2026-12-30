import { TRPCClientError } from "@trpc/client";
import { describe, expect, it } from "vitest";
import {
	isCvUnavailable,
	shouldRetryCvLoad,
} from "../../../src/features/cv-editor/utils/cvLoadError";

const trpcError = (code: string) =>
	Object.assign(TRPCClientError.from(new Error("x")), { data: { code } });

describe("chargement d'un CV impossible", () => {
	it.each(["NOT_FOUND", "FORBIDDEN"])("%s : introuvable, sans nouvel essai", (code) => {
		expect(isCvUnavailable(trpcError(code))).toBe(true);
		expect(shouldRetryCvLoad(0, trpcError(code))).toBe(false);
	});

	it.each([trpcError("INTERNAL_SERVER_ERROR"), new Error("réseau")])(
		"panne passagère : trois nouveaux essais",
		(err) => {
			expect(isCvUnavailable(err)).toBe(false);
			expect([0, 2, 3].map((n) => shouldRetryCvLoad(n, err))).toEqual([true, true, false]);
		},
	);
});
