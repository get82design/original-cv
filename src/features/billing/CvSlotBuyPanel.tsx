import { Button } from "primereact/button";
import { formatCredits } from "@/utils/creditLabels";
import type { SalesConsent } from "@/utils/salesTerms";
import { SalesConsentGate } from "./SalesConsentGate";

export type CvSlotBuyOptions = {
	/** Prix payé (promo déduite) */
	priceCents: number;
	/** Prix catalogue ; supérieur à `priceCents` quand une promo s'applique */
	listPriceCents: number;
	/** Achat en € ouvert (Price Stripe configuré). */
	available: boolean;
	/** Coûts en crédits ; null = option non proposée. */
	costPaidCredits: number | null;
	costFreeCredits: number | null;
	canPayPaid: boolean;
	canPayFree: boolean;
	pending: boolean;
	onBuyEuros: (consent: SalesConsent) => void;
	onBuyCredits: (choice: "free" | "paid") => void;
};

const formatPrice = (cents: number) =>
	new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);

const BUTTON_CLASS =
	"!border-primary !text-primary dark:!border-primary-dark dark:!text-primary-dark";

type CvSlotBuyPanelProps = {
	/** Offre d'emplacement ; null tant qu'elle n'est pas chargée. */
	slot: CvSlotBuyOptions | null;
	/** Bloque aussi les boutons (ex. un remplacement est en cours). */
	disabled?: boolean;
};

/** Boutons d'achat d'un emplacement CV : en €, en Originals, en Minis. */
export const CvSlotBuyPanel = ({ slot, disabled = false }: CvSlotBuyPanelProps) => {
	if (slot === null) {
		return <p className="m-0 text-sm text-zinc-500">Chargement de l’offre…</p>;
	}
	const euroButton = (consent: SalesConsent | null) => (
		<div>
			<Button
				type="button"
				label={
					slot.listPriceCents > slot.priceCents
						? `Payer ${formatPrice(slot.priceCents)} (au lieu de ${formatPrice(slot.listPriceCents)})`
						: `Payer ${formatPrice(slot.priceCents)}`
				}
				outlined
				onClick={() => {
					if (consent) slot.onBuyEuros(consent);
				}}
				disabled={disabled || slot.pending || !slot.available || !consent}
				className={BUTTON_CLASS}
			/>
		</div>
	);
	const hasCreditOption = slot.costPaidCredits !== null || slot.costFreeCredits !== null;

	return (
		<div className="flex flex-col gap-4">
			{slot.available ? (
				<SalesConsentGate variant="ACCOUNT" disabled={disabled || slot.pending}>
					{euroButton}
				</SalesConsentGate>
			) : (
				euroButton(null)
			)}
			{hasCreditOption ? (
				<div className="flex flex-col gap-2">
					<p className="m-0 text-xs text-zinc-500 dark:text-zinc-400">Ou avec vos crédits :</p>
					<div className="flex flex-wrap gap-2">
						{slot.costPaidCredits !== null && (
							<Button
								type="button"
								label={formatCredits("paid", slot.costPaidCredits)}
								outlined
								onClick={() => slot.onBuyCredits("paid")}
								disabled={disabled || slot.pending || !slot.canPayPaid}
								tooltip={slot.canPayPaid ? undefined : "Originals insuffisants"}
								tooltipOptions={{ showOnDisabled: true }}
								className={BUTTON_CLASS}
							/>
						)}
						{slot.costFreeCredits !== null && (
							<Button
								type="button"
								label={formatCredits("free", slot.costFreeCredits)}
								outlined
								onClick={() => slot.onBuyCredits("free")}
								disabled={disabled || slot.pending || !slot.canPayFree}
								tooltip={slot.canPayFree ? undefined : "Minis insuffisants"}
								tooltipOptions={{ showOnDisabled: true }}
								className={BUTTON_CLASS}
							/>
						)}
					</div>
				</div>
			) : null}
		</div>
	);
};
