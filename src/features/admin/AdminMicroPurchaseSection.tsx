import { trpc } from "@utils/trpc";
import { Button } from "primereact/button";
import { InputNumber } from "primereact/inputnumber";
import { InputText } from "primereact/inputtext";
import { Toast } from "primereact/toast";
import { useEffect, useRef, useState } from "react";
import { AppCard } from "@/components/card/AppCard";
import { getClientErrorMessage } from "@/utils/clientError";

/** Section « Micro achat » : une carte par produit (pour l'instant, l'emplacement CV). */
export function AdminMicroPurchaseSection() {
	return (
		<section className="mb-8">
			<h3 className="mb-3 m-0 text-sm font-semibold uppercase tracking-wide text-zinc-500">
				Micro achat
			</h3>
			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				<CvSlotOfferCard />
				<GuestPdfOfferCard />
			</div>
		</section>
	);
}

/** Offre « impression sans compte » : prix € et Price Stripe des modèles gratuits (repli env si vide). */
function GuestPdfOfferCard() {
	const toast = useRef<Toast>(null);
	const utils = trpc.useUtils();
	const offerQuery = trpc.admin.getGuestPdfOffer.useQuery();
	const [priceEuros, setPriceEuros] = useState<number | null>(null);
	const [stripePriceId, setStripePriceId] = useState("");

	useEffect(() => {
		const data = offerQuery.data;
		if (!data) return;
		setPriceEuros(data.configured.priceCents !== null ? data.configured.priceCents / 100 : null);
		setStripePriceId(data.configured.stripePriceId ?? "");
	}, [offerQuery.data]);

	const mutation = trpc.admin.updateGuestPdfOffer.useMutation({
		onSuccess: async () => {
			await utils.admin.getGuestPdfOffer.invalidate();
			toast.current?.show({ severity: "success", summary: "Offre enregistrée", life: 2500 });
		},
		onError: (err) => {
			toast.current?.show({
				severity: "error",
				summary: "Erreur",
				detail: getClientErrorMessage(err, "Impossible d’enregistrer"),
				life: 4000,
			});
		},
	});

	const offer = offerQuery.data;
	const save = () =>
		mutation.mutate({
			priceCents: priceEuros === null ? null : Math.round(priceEuros * 100),
			stripePriceId: stripePriceId.trim() || null,
		});

	return (
		<AppCard className="admin-filters">
			<Toast ref={toast} position="top-center" />
			<p className="m-0 text-base font-semibold text-zinc-900 dark:text-zinc-100">
				Impression sans compte
			</p>
			<p className="mb-3 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
				PDF sans logo pour un visiteur non connecté, sur un modèle gratuit. Un modèle premium garde
				son propre prix (page Modèles). Sans crédit ni cadeau.
			</p>
			<div className="flex flex-col gap-3">
				<label htmlFor="admin-guest-price" className="flex flex-col gap-1 text-sm">
					<span className="text-zinc-600 dark:text-zinc-400">Prix (€)</span>
					<InputNumber
						id="admin-guest-price"
						value={priceEuros}
						onValueChange={(e) => setPriceEuros(e.value ?? null)}
						mode="currency"
						currency="EUR"
						locale="fr-FR"
						minFractionDigits={2}
						min={0.01}
						placeholder={offer ? `${(offer.priceCents / 100).toFixed(2)} € (défaut)` : undefined}
					/>
				</label>
				<label htmlFor="admin-guest-stripe-price" className="flex flex-col gap-1 text-sm">
					<span className="text-zinc-600 dark:text-zinc-400">Price Stripe (price_…)</span>
					<InputText
						id="admin-guest-stripe-price"
						value={stripePriceId}
						onChange={(e) => setStripePriceId(e.target.value)}
						placeholder="price_…"
					/>
					<span className="text-xs text-zinc-500 dark:text-zinc-400">
						Montant encaissé = celui du Price ; le prix ci-dessus sert à l’affichage. Vide =
						variable d’environnement ; sans Price, l’achat est fermé sur les modèles gratuits
						{offer
							? offer.stripePriceId
								? " (actuellement ouvert)."
								: " (actuellement fermé)."
							: "."}
					</span>
				</label>
			</div>
			<div className="mt-4 flex justify-end">
				<Button
					type="button"
					label="Enregistrer"
					size="small"
					loading={mutation.isPending}
					onClick={save}
				/>
			</div>
		</AppCard>
	);
}

/** Offre « emplacement CV » : prix €, Price Stripe (repli env si vide), prix en crédits. */
function CvSlotOfferCard() {
	const toast = useRef<Toast>(null);
	const utils = trpc.useUtils();
	const offerQuery = trpc.admin.getCvSlotOffer.useQuery();
	const [priceEuros, setPriceEuros] = useState<number | null>(null);
	const [stripePriceId, setStripePriceId] = useState("");
	const [costPaid, setCostPaid] = useState<number | null>(null);
	const [costFree, setCostFree] = useState<number | null>(null);

	useEffect(() => {
		const data = offerQuery.data;
		if (!data) return;
		setPriceEuros(data.configured.priceCents !== null ? data.configured.priceCents / 100 : null);
		setStripePriceId(data.configured.stripePriceId ?? "");
		setCostPaid(data.costPaidCredits);
		setCostFree(data.costFreeCredits);
	}, [offerQuery.data]);

	const mutation = trpc.admin.updateCvSlotOffer.useMutation({
		onSuccess: async () => {
			await Promise.all([
				utils.admin.getCvSlotOffer.invalidate(),
				utils.billing.getCvSlotOffer.invalidate(),
			]);
			toast.current?.show({ severity: "success", summary: "Offre enregistrée", life: 2500 });
		},
		onError: (err) => {
			toast.current?.show({
				severity: "error",
				summary: "Erreur",
				detail: getClientErrorMessage(err, "Impossible d’enregistrer"),
				life: 4000,
			});
		},
	});

	const offer = offerQuery.data;
	const save = () =>
		mutation.mutate({
			priceCents: priceEuros === null ? null : Math.round(priceEuros * 100),
			stripePriceId: stripePriceId.trim() || null,
			costPaidCredits: costPaid,
			costFreeCredits: costFree,
		});

	return (
		<AppCard className="admin-filters">
			<Toast ref={toast} position="top-center" />
			<p className="m-0 text-base font-semibold text-zinc-900 dark:text-zinc-100">Emplacement CV</p>
			<p className="mb-3 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
				1 emplacement de CV supplémentaire à vie par achat.
			</p>
			<div className="flex flex-col gap-3">
				<label htmlFor="admin-slot-price" className="flex flex-col gap-1 text-sm">
					<span className="text-zinc-600 dark:text-zinc-400">Prix (€)</span>
					<InputNumber
						id="admin-slot-price"
						value={priceEuros}
						onValueChange={(e) => setPriceEuros(e.value ?? null)}
						mode="currency"
						currency="EUR"
						locale="fr-FR"
						minFractionDigits={2}
						min={0.01}
						placeholder={offer ? `${(offer.priceCents / 100).toFixed(2)} € (défaut)` : undefined}
					/>
				</label>
				<label htmlFor="admin-slot-stripe-price" className="flex flex-col gap-1 text-sm">
					<span className="text-zinc-600 dark:text-zinc-400">Price Stripe (price_…)</span>
					<InputText
						id="admin-slot-stripe-price"
						value={stripePriceId}
						onChange={(e) => setStripePriceId(e.target.value)}
						placeholder="price_…"
					/>
					<span className="text-xs text-zinc-500 dark:text-zinc-400">
						Montant encaissé = celui du Price ; le prix ci-dessus sert à l’affichage. Vide =
						variable d’environnement ; sans Price, l’achat en € est fermé
						{offer
							? offer.stripePriceId
								? " (actuellement ouvert)."
								: " (actuellement fermé)."
							: "."}
					</span>
				</label>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<label htmlFor="admin-slot-cost-paid" className="flex flex-col gap-1 text-sm">
						<span className="text-zinc-600 dark:text-zinc-400">Prix en crédits payants</span>
						<InputNumber
							id="admin-slot-cost-paid"
							value={costPaid}
							onValueChange={(e) => setCostPaid(e.value ?? null)}
							min={1}
							max={1000}
							placeholder="Vide = non proposé"
						/>
					</label>
					<label htmlFor="admin-slot-cost-free" className="flex flex-col gap-1 text-sm">
						<span className="text-zinc-600 dark:text-zinc-400">Prix en crédits gratuits</span>
						<InputNumber
							id="admin-slot-cost-free"
							value={costFree}
							onValueChange={(e) => setCostFree(e.value ?? null)}
							min={1}
							max={1000}
							placeholder="Vide = non proposé"
						/>
					</label>
				</div>
			</div>
			<div className="mt-4 flex justify-end">
				<Button
					type="button"
					label="Enregistrer"
					size="small"
					loading={mutation.isPending}
					onClick={save}
				/>
			</div>
		</AppCard>
	);
}
