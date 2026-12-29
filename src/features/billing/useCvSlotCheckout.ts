import { trpc } from "@utils/trpc";
import { getClientErrorMessage } from "@/utils/clientError";
import type { CvSlotBuyOptions } from "./CvSlotBuyPanel";

/**
 * Achète 1 emplacement de CV : en € (Checkout Stripe puis redirection) ou en crédits
 * (immédiat, `onCreditsBought`). Expose l'offre prête pour `CvSlotBuyPanel` (`slot`)
 * et le quota (`cvUsed` / `cvLimit`).
 * `returnPath` = page où revenir après Stripe (défaut : /profile).
 */
export function useCvSlotCheckout(
	onError: (message: string) => void,
	onCreditsBought?: () => void,
	returnPath?: string,
) {
	const utils = trpc.useUtils();
	const offerQuery = trpc.billing.getCvSlotOffer.useQuery(undefined, { staleTime: 60_000 });
	// Prix promo calculé par le serveur ; à défaut, prix catalogue de l'offre.
	const quoteQuery = trpc.billing.quotePrice.useQuery({ kind: "CV_SLOT" }, { staleTime: 60_000 });
	const mutation = trpc.billing.createCvSlotCheckout.useMutation({
		onSuccess: (data) => {
			window.location.assign(data.url);
		},
		onError: (err) => {
			onError(getClientErrorMessage(err, "Une erreur est survenue."));
		},
	});
	const creditsMutation = trpc.billing.buyCvSlotWithCredits.useMutation({
		onSuccess: async () => {
			await Promise.all([
				utils.billing.getCvSlotOffer.invalidate(),
				utils.user.getDownloadStatus.invalidate(),
			]);
			onCreditsBought?.();
		},
		onError: (err) => {
			onError(getClientErrorMessage(err, "Une erreur est survenue."));
		},
	});

	const offer = offerQuery.data;
	const pending = mutation.isPending || creditsMutation.isPending;
	const slot: CvSlotBuyOptions | null = offer
		? {
				priceCents: quoteQuery.data?.finalPriceCents ?? offer.priceCents,
				listPriceCents: offer.priceCents,
				available: offer.available,
				costPaidCredits: offer.costPaidCredits,
				costFreeCredits: offer.costFreeCredits,
				canPayPaid: offer.canPayPaid,
				canPayFree: offer.canPayFree,
				pending,
				onBuyEuros: (consent) =>
					mutation.mutate({ consent, ...(returnPath ? { returnPath } : {}) }),
				onBuyCredits: (choice) => creditsMutation.mutate({ choice }),
			}
		: null;

	return {
		slot,
		cvUsed: offer?.cvUsed ?? null,
		cvLimit: offer?.cvLimit ?? null,
		isPending: pending,
	};
}
