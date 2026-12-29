import type { OrderKind, OrderStatus } from "../../../generated/prisma/enums";
import { parisDaysBetween, WITHDRAWAL_DELAY_DAYS } from "../../utils/withdrawal";

/** Faits relevés en base depuis le paiement (`since` = depuis `paidAt`). */
export type RefundFacts = {
	kind: OrderKind;
	status: OrderStatus;
	amountCents: number;
	paidAt: Date | null;
	requestedAt: Date;
	/** Crédits accordés par la commande */
	packOriginals: number;
	packMinis: number;
	/** Solde actuel d'Originals ; null = compte supprimé */
	originalsBalance: number | null;
	originalsSpentSince: number;
	minisSpentSince: number;
	/** Autre commande créditée ou ajustement admin : le solde ne reflète plus ce seul pack */
	balanceChangedSince: boolean;
	/** Téléchargements avec le modèle acheté (ou dont le modèle est inconnu) */
	templateDownloadsSince: number;
	/** PDF invité dont la fourniture a commencé */
	guestSupplyStarted: boolean;
};

export type SuggestedRefund = {
	/** null = pas de calcul fiable, à traiter à la main */
	amountCents: number | null;
	note: string;
};

const manual = (note: string): SuggestedRefund => ({ amountCents: null, note });

/**
 * Montant suggéré à l'admin, selon l'article 6 des CGV. Prudent : au moindre doute sur ce qui a
 * été consommé, aucun montant. Ne déclenche jamais de remboursement.
 */
export function suggestRefund(facts: RefundFacts): SuggestedRefund {
	if (facts.status !== "PAID" || !facts.paidAt) {
		return manual("Commande déjà remboursée (en tout ou partie) : à vérifier dans Stripe.");
	}
	if (parisDaysBetween(facts.paidAt, facts.requestedAt) > WITHDRAWAL_DELAY_DAYS) {
		return manual(
			"Demande reçue plus de 14 jours après l'achat : vérifiez le délai (week-ends et jours fériés).",
		);
	}
	const full = (note: string): SuggestedRefund => ({ amountCents: facts.amountCents, note });

	if (facts.kind === "GUEST_PDF") {
		return facts.guestSupplyStarted
			? manual("PDF déjà fourni ou en cours : droit de rétractation en principe perdu.")
			: full("PDF non fourni : remboursement intégral.");
	}
	if (facts.originalsBalance === null) {
		return manual("Compte supprimé : consommation inconnue.");
	}
	if (facts.kind === "CV_SLOT") {
		return full("Règle à fixer dans les CGV ; à défaut, remboursement intégral.");
	}
	if (facts.kind === "TEMPLATE_UNLOCK") {
		const giftsUntouched =
			facts.packOriginals + facts.packMinis === 0 ||
			facts.originalsSpentSince + facts.minisSpentSince === 0;
		return facts.templateDownloadsSince === 0 && giftsUntouched
			? full("Aucun téléchargement avec ce modèle ni crédit utilisé : remboursement intégral.")
			: manual("Modèle ou crédits peut-être utilisés : règle à fixer dans les CGV.");
	}

	const pack = facts.packOriginals;
	if (pack <= 0) return manual("Pack sans Original : calcul à faire à la main.");
	if (facts.originalsSpentSince === 0 && facts.originalsBalance >= pack) {
		return full("Aucun Original utilisé depuis l'achat : remboursement intégral.");
	}
	// Tous les Originals dépensés viennent de ce pack seulement si le solde + les dépenses
	// redonnent exactement sa taille.
	if (!facts.balanceChangedSince && facts.originalsBalance + facts.originalsSpentSince === pack) {
		return {
			amountCents: Math.round((facts.amountCents * facts.originalsBalance) / pack),
			note: `${facts.originalsBalance} Original(s) non utilisé(s) sur ${pack}.`,
		};
	}
	return manual("Solde mêlé à d'autres crédits : part utilisée du pack impossible à établir.");
}
