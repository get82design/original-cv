import { trpc } from "@utils/trpc";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { useState } from "react";
import { getClientErrorMessage } from "@/utils/clientError";
import { formatCredits } from "@/utils/creditLabels";

function formatPrice(cents: number) {
	return new Intl.NumberFormat("fr-FR", {
		style: "currency",
		currency: "EUR",
	}).format(cents / 100);
}

export interface DialogBuyCreditsProps {
	visible: boolean;
	onHide: () => void;
}

/** Choix d'un pack de crédits puis Checkout Stripe (retour sur /profile). */
export const DialogBuyCredits = ({ visible, onHide }: DialogBuyCreditsProps) => {
	const [error, setError] = useState<string | null>(null);
	const packsQuery = trpc.billing.listPurchasablePacks.useQuery(undefined, { enabled: visible });
	const checkoutMutation = trpc.billing.createCreditPackCheckout.useMutation({
		onSuccess: (data) => {
			window.location.assign(data.url);
		},
		onError: (err) => {
			setError(getClientErrorMessage(err, "Une erreur est survenue."));
		},
	});

	return (
		<Dialog
			visible={visible}
			onHide={onHide}
			header="Acheter des Originals"
			className="dialog-buy-credits"
			style={{ width: "520px", maxWidth: "94vw" }}
			closable={!checkoutMutation.isPending}
		>
			<div className="flex flex-col gap-3 p-2 text-zinc-900 dark:text-zinc-100">
				{error ? (
					<p className="m-0 text-xs text-red-600 dark:text-red-400">
						Paiement impossible : {error}
					</p>
				) : null}
				{packsQuery.isLoading ? (
					<p className="m-0 text-sm text-zinc-500">Chargement des packs…</p>
				) : (packsQuery.data?.length ?? 0) === 0 ? (
					<p className="m-0 text-sm text-zinc-500">Aucun pack en vente pour le moment.</p>
				) : (
					<ul className="m-0 flex list-none flex-col gap-2 p-0">
						{packsQuery.data?.map((pack) => {
							const pending =
								checkoutMutation.isPending && checkoutMutation.variables?.packId === pack.id;
							return (
								<li
									key={pack.id}
									className="flex items-center justify-between gap-3 rounded-md border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-950"
								>
									<div>
										<p className="m-0 text-sm font-semibold">
											{pack.name}
											<span className="ml-2 font-normal text-zinc-500">
												{formatPrice(pack.priceCents)}
											</span>
										</p>
										<p className="m-0 mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
											{formatCredits("paid", pack.downloadCredits)} (sans logo)
											{pack.freeDownloads > 0
												? ` · ${formatCredits("free", pack.freeDownloads)} (avec logo)`
												: ""}
										</p>
									</div>
									<Button
										type="button"
										label="Acheter"
										size="small"
										loading={pending}
										disabled={checkoutMutation.isPending}
										onClick={() => {
											setError(null);
											checkoutMutation.mutate({ packId: pack.id });
										}}
									/>
								</li>
							);
						})}
					</ul>
				)}
			</div>
		</Dialog>
	);
};
