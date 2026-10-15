import { trpc } from "@utils/trpc";
import { useRouter } from "next/router";
import { Button } from "primereact/button";
import { Toast } from "primereact/toast";
import { useEffect, useRef } from "react";
import { getClientErrorMessage } from "@/utils/clientError";

function formatPrice(cents: number) {
	return new Intl.NumberFormat("fr-FR", {
		style: "currency",
		currency: "EUR",
	}).format(cents / 100);
}

/** Achat de packs de crédits (Checkout Stripe, compte connecté). */
export const ProfileCreditPacks = () => {
	const router = useRouter();
	const toast = useRef<Toast>(null);
	const toastedCheckout = useRef<string | null>(null);
	const utils = trpc.useUtils();
	const packsQuery = trpc.billing.listPurchasablePacks.useQuery();
	const statusQuery = trpc.user.getDownloadStatus.useQuery();
	const checkoutMutation = trpc.billing.createCreditPackCheckout.useMutation({
		onSuccess: (data) => {
			window.location.assign(data.url);
		},
		onError: (err) => {
			toast.current?.show({
				severity: "error",
				summary: "Paiement impossible",
				detail: getClientErrorMessage(err, "Une erreur est survenue."),
				life: 5000,
			});
		},
	});

	useEffect(() => {
		if (!router.isReady) return;
		const flag = router.query.checkout;
		if (flag !== "success" && flag !== "cancel") return;
		if (toastedCheckout.current === flag) return;
		toastedCheckout.current = flag;
		if (flag === "success") {
			void utils.user.getDownloadStatus.invalidate();
			void utils.billing.listPurchasablePacks.invalidate();
			void utils.billing.getCvSlotOffer.invalidate();
			void utils.unlockedTemplate.findAll.invalidate();
			toast.current?.show({
				severity: "success",
				summary: "Paiement reçu",
				detail: "Votre achat sera pris en compte dans un instant.",
				life: 4000,
			});
		} else {
			toast.current?.show({
				severity: "info",
				summary: "Paiement annulé",
				life: 3000,
			});
		}
		void router.replace("/profile", undefined, { shallow: true });
	}, [router, utils]);

	const credits = statusQuery.data?.downloadCredits ?? 0;
	const freeRemaining = statusQuery.data?.freeDownloadsRemaining ?? 0;

	return (
		<section className="mt-8 rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-700 dark:bg-zinc-900/50">
			<Toast ref={toast} position="top-center" />
			<p className="m-0 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Crédits</p>
			<p className="m-0 mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
				{credits} crédit{credits > 1 ? "s" : ""} sans logo · {freeRemaining} export
				{freeRemaining > 1 ? "s" : ""} avec logo
			</p>
			{packsQuery.isLoading ? (
				<p className="m-0 mt-3 text-sm text-zinc-500">Chargement des packs…</p>
			) : (packsQuery.data?.length ?? 0) === 0 ? (
				<p className="m-0 mt-3 text-sm text-zinc-500">Aucun pack en vente pour le moment.</p>
			) : (
				<ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
					{packsQuery.data?.map((pack) => {
						const pending =
							checkoutMutation.isPending && checkoutMutation.variables?.packId === pack.id;
						return (
							<li
								key={pack.id}
								className="flex flex-col gap-2 rounded-md border border-zinc-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-700 dark:bg-zinc-950"
							>
								<div>
									<p className="m-0 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
										{pack.name}
										<span className="ml-2 font-normal text-zinc-500">
											{formatPrice(pack.priceCents)}
										</span>
									</p>
									<p className="m-0 mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
										{pack.downloadCredits} crédit{pack.downloadCredits > 1 ? "s" : ""} sans logo
										{pack.freeDownloads > 0
											? ` · ${pack.freeDownloads} export${pack.freeDownloads > 1 ? "s" : ""} avec logo`
											: ""}
									</p>
									{pack.description ? (
										<p className="m-0 mt-1 text-xs text-zinc-600 dark:text-zinc-400">
											{pack.description}
										</p>
									) : null}
								</div>
								<Button
									type="button"
									label="Acheter"
									size="small"
									loading={pending}
									disabled={checkoutMutation.isPending}
									onClick={() => checkoutMutation.mutate({ packId: pack.id })}
								/>
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
};
