import { trpc } from "@utils/trpc";
import type { CvFormValues } from "@/services/schemas/cvSave.schema";
import { getClientErrorMessage } from "@/utils/clientError";

/**
 * Impression unique sans compte : envoie le CV au serveur (snapshot figé), ouvre Checkout
 * puis redirige. Le retour se fait sur `/telecharger/[token]`.
 */
export function useGuestPdfCheckout(onError: (message: string) => void) {
	const mutation = trpc.guest.createCheckout.useMutation({
		onSuccess: (data) => {
			window.location.assign(data.url);
		},
		onError: (err) => {
			onError(getClientErrorMessage(err, "Une erreur est survenue."));
		},
	});

	return {
		startCheckout: (cv: CvFormValues) => mutation.mutate({ cv }),
		isPending: mutation.isPending,
	};
}
