import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime";
import type { NextRouter } from "next/router";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResetPasswordCompo } from "../../../src/features/auth/ResetPasswordCompo";
import { trpc, trpcClient } from "../../../utils/trpc";

/** Premier rendu de la page, avant tout effet : c'est lui que React compare au HTML du serveur. */
function premierRendu(isReady: boolean, query: NextRouter["query"] = {}) {
	const router = { isReady, query } as unknown as NextRouter;
	const queryClient = new QueryClient();
	const page = createElement(
		RouterContext.Provider,
		{ value: router },
		createElement(ResetPasswordCompo),
	);
	return renderToString(
		createElement(trpc.Provider, {
			client: trpcClient,
			queryClient,
			// biome-ignore lint/correctness/noChildrenProp: `children` est requis par le type de trpc.Provider
			children: createElement(QueryClientProvider, { client: queryClient }, page),
		}),
	);
}

describe("ResetPasswordCompo", () => {
	it("sans jeton : même premier rendu côté serveur et côté navigateur", () => {
		// Sans paramètre d'URL, Next donne isReady=false au serveur et true au navigateur.
		expect(premierRendu(true)).toBe(premierRendu(false));
	});

	it("avec jeton : même premier rendu, que le routeur soit prêt ou non", () => {
		expect(premierRendu(true, { token: "abc" })).toBe(premierRendu(false));
	});
});
