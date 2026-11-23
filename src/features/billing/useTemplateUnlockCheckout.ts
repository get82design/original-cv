import { trpc } from "@utils/trpc";
import { getClientErrorMessage } from "@/utils/clientError";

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
		startCheckout: (templateId: string, returnPath?: string, code?: string) =>
			mutation.mutate({
				templateId,
				...(returnPath ? { returnPath } : {}),
				...(code ? { code } : {}),
			}),
		isPending: mutation.isPending,
	};
}
