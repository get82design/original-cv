export function formatEuros(cents: number) {
	return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}

type PromoPriceProps = {
	listPriceCents: number;
	finalPriceCents: number;
	/** Libellé de la promo retenue, affiché sous le prix */
	promotionName?: string | null;
	className?: string;
};

/** Prix barré + prix promo quand une remise s'applique, sinon le prix seul. */
export const PromoPrice = ({
	listPriceCents,
	finalPriceCents,
	promotionName,
	className,
}: PromoPriceProps) => {
	if (finalPriceCents >= listPriceCents) {
		return <span className={className}>{formatEuros(finalPriceCents)}</span>;
	}
	return (
		<span className={className}>
			<s className="mr-1.5 text-zinc-400 dark:text-zinc-500">{formatEuros(listPriceCents)}</s>
			<span className="font-semibold text-emerald-700 dark:text-emerald-400">
				{formatEuros(finalPriceCents)}
			</span>
			{promotionName ? (
				<span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
					{promotionName}
				</span>
			) : null}
		</span>
	);
};
