import { trpc } from "@utils/trpc";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { useState } from "react";
import { PromoCodeField } from "@/features/billing/PromoCodeField";
import { PromoPrice } from "@/features/billing/PromoPrice";
import { SalesConsentGate } from "@/features/billing/SalesConsentGate";
import { getClientErrorMessage } from "@/utils/clientError";
import { formatCredits } from "@/utils/creditLabels";

export interface DialogBuyCreditsProps {
	visible: boolean;
	onHide: () => void;
}

/** Choix d'un pack de crédits puis Checkout Stripe (retour sur /profile). */
export const DialogBuyCredits = ({ visible, onHide }: DialogBuyCreditsProps) => {
	const [error, setError] = useState<string | null>(null);
	const [appliedCode, setAppliedCode] = useState<string | null>(null);
	const packsQuery = trpc.billing.listPurchasablePacks.useQuery(undefined, { enabled: visible });
	// Prix calculés par le serveur (promos + code) : l'affichage ne décide de rien.
	const quotesQuery = trpc.billing.quotePacks.useQuery(appliedCode ? { code: appliedCode } : {}, {
		enabled: visible,
		placeholderData: (previous) => previous,
	});
	const quotes = quotesQuery.data ?? [];
	const allCodesRejected =
		appliedCode !== null && quotes.length > 0 && quotes.every((q) => q.codeError);
	const codeError = allCodesRejected ? (quotes[0]?.codeError ?? null) : null;
	const codeIgnored = appliedCode !== null && quotes.some((q) => q.codeIgnored);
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
				<PromoCodeField
					appliedCode={appliedCode}
					onApply={setAppliedCode}
					error={codeError}
					info={
						codeIgnored
							? "Une promotion plus avantageuse est déjà appliquée : le code n'est pas utilisé."
							: null
					}
					disabled={checkoutMutation.isPending}
				/>
				{packsQuery.isLoading ? (
					<p className="m-0 text-sm text-zinc-500">Chargement des packs…</p>
				) : (packsQuery.data?.length ?? 0) === 0 ? (
					<p className="m-0 text-sm text-zinc-500">Aucun pack en vente pour le moment.</p>
				) : (
					<SalesConsentGate variant="ACCOUNT" disabled={checkoutMutation.isPending}>
						{(consent) => (
							<ul className="m-0 flex list-none flex-col gap-2 p-0">
								{packsQuery.data?.map((pack) => {
									const quote = quotes.find((q) => q.packId === pack.id);
									const packCodeError = !allCodesRejected ? (quote?.codeError ?? null) : null;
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
													<PromoPrice
														className="ml-2 font-normal text-zinc-500"
														listPriceCents={quote?.listPriceCents ?? pack.priceCents}
														finalPriceCents={quote?.finalPriceCents ?? pack.priceCents}
														promotionName={quote?.promotionName ?? null}
													/>
												</p>
												{packCodeError ? (
													<p className="m-0 mt-0.5 text-xs text-red-600 dark:text-red-400">
														{packCodeError}
													</p>
												) : null}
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
												disabled={checkoutMutation.isPending || !consent}
												onClick={() => {
													if (!consent) return;
													setError(null);
													checkoutMutation.mutate({
														packId: pack.id,
														consent,
														...(appliedCode && !packCodeError ? { code: appliedCode } : {}),
													});
												}}
											/>
										</li>
									);
								})}
							</ul>
						)}
					</SalesConsentGate>
				)}
			</div>
		</Dialog>
	);
};
