/** Minimum encaissable par Stripe en EUR : une promo ne descend jamais en dessous. */
export const MIN_FINAL_PRICE_CENTS = 50;

export type PromotionDiscount = {
	discountType: "PERCENT" | "AMOUNT";
	/** PERCENT : 1 à 100 ; AMOUNT : centimes */
	discountValue: number;
};

export type PricedPromotion = PromotionDiscount & {
	id: string;
	/** Libellé admin, repris comme nom du coupon Stripe */
	name: string;
	scope: "ITEM" | "SITE" | "CODE";
};

export type PriceQuote = {
	listPriceCents: number;
	discountCents: number;
	finalPriceCents: number;
	/** Promo retenue (null = prix catalogue) */
	promotion: PricedPromotion | null;
	/** Code saisi mais battu par une promo automatique plus avantageuse : il n'est pas consommé. */
	codeIgnored: boolean;
};

/** Remise brute d'une promo sur un prix, bornée pour laisser au moins `MIN_FINAL_PRICE_CENTS`. */
export function discountFor(listPriceCents: number, promo: PromotionDiscount): number {
	const room = Math.max(0, listPriceCents - MIN_FINAL_PRICE_CENTS);
	const raw =
		promo.discountType === "PERCENT"
			? Math.floor((listPriceCents * Math.min(100, Math.max(0, promo.discountValue))) / 100)
			: Math.max(0, promo.discountValue);
	return Math.min(raw, room);
}

/**
 * Prix final : une seule promo, la plus avantageuse. Entre promos automatiques (article / site)
 * comme entre automatique et code, on ne cumule jamais. À remise égale, l'automatique l'emporte
 * (le code n'est pas consommé pour rien).
 */
export function computePrice(input: {
	listPriceCents: number;
	automatic: PricedPromotion[];
	code?: PricedPromotion | null;
}): PriceQuote {
	const { listPriceCents } = input;
	let best: { promo: PricedPromotion; discount: number } | null = null;
	for (const promo of input.automatic) {
		const discount = discountFor(listPriceCents, promo);
		if (discount > 0 && (!best || discount > best.discount)) best = { promo, discount };
	}

	let codeIgnored = false;
	if (input.code) {
		const discount = discountFor(listPriceCents, input.code);
		if (discount > 0 && (!best || discount > best.discount)) {
			best = { promo: input.code, discount };
		} else {
			codeIgnored = true;
		}
	}

	const discountCents = best?.discount ?? 0;
	return {
		listPriceCents,
		discountCents,
		finalPriceCents: listPriceCents - discountCents,
		promotion: best?.promo ?? null,
		codeIgnored,
	};
}
