import { trpc } from "@utils/trpc";
import { getClientErrorMessage } from "@/utils/clientError";
import type { SalesConsent } from "@/utils/salesTerms";

/**
 * Débloque un template premium en € : ouvre le Checkout Stripe puis redirige.
 * `returnPath` = page où revenir après paiement (chemin interne, ex. `/cv/abc`).
 */
export function useTemplateUnlockCheckout(onError: (message: string) => void) {
	const mutation = trpc.billing.createTemplateUnlockCheckout.useMutation({
		onSuccess: (data) => {
			window.location.assign(data.url);
		},
		onError: (err) => {
			onError(getClientErrorMessage(err, "Une erreur est survenue."));
		},
	});

	return {
		startCheckout: (
			templateId: string,
			consent: SalesConsent,
			returnPath?: string,
			code?: string,
		) =>
			mutation.mutate({
				templateId,
				consent,
				...(returnPath ? { returnPath } : {}),
				...(code ? { code } : {}),
			}),
		isPending: mutation.isPending,
	};
}
