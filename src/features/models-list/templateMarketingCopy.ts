import { formatEuros } from "@/features/billing/PromoPrice";
import { formatCredits } from "@/utils/creditLabels";
import type { TemplateStyleCategory } from "../../../generated/prisma/enums";
import { templateStyleLabel } from "@/utils/templateStyleCategory";

/**
 * Texte marketing court pour la fiche `/modeles/[slug]`.
 */
export function buildTemplateMarketingCopy(input: {
	name: string;
	columns: number;
	isPremium: boolean;
	isFeatured: boolean;
	styleCategory: TemplateStyleCategory;
}): { title: string; description: string; blurb: string } {
	const cols = input.columns > 1 ? "2 colonnes" : "1 colonne";
	const tier = input.isPremium ? "premium" : "gratuit";
	const style = templateStyleLabel(input.styleCategory).toLowerCase();
	const featured = input.isFeatured ? " Mis en avant dans le catalogue." : "";

	const title = `Modèle de CV ${input.name} — OriginalCV`;
	const description = `CV ${input.name} (${cols}, style ${style}, ${tier}) : créez et personnalisez votre curriculum vitae en ligne avec OriginalCV.`;
	const next = input.isPremium
		? "Adaptez couleurs et mise en page librement ; le téléchargement du CV demande de débloquer le modèle."
		: "Adaptez couleurs et mise en page, puis exportez votre CV.";
	const blurb = `Le modèle ${input.name} est un design ${style} en ${cols}, accès ${tier}.${featured} ${next}`;

	return { title, description, blurb };
}

/** Ce qu’il faut pour télécharger un CV avec ce modèle ; `null` pour un modèle gratuit. */
export function buildTemplateUnlockNotice(input: {
	isPremium: boolean;
	isPurchasable: boolean;
	priceCents: number | null;
	priceCredits: number | null;
	isUnlocked: boolean;
}): { title: string; detail: string } | null {
	if (!input.isPremium) return null;
	if (input.isUnlocked) {
		return {
			title: "Modèle premium débloqué",
			detail: "Vous pouvez télécharger vos CV créés avec ce modèle.",
		};
	}

	// Mêmes conditions que la fenêtre de téléchargement
	const prices = [
		input.isPurchasable && input.priceCents ? formatEuros(input.priceCents) : null,
		input.priceCredits && input.priceCredits > 0
			? `${formatCredits("paid", input.priceCredits)} depuis l’éditeur`
			: null,
	].filter((price) => price !== null);
	return {
		title: "Modèle premium : à débloquer pour télécharger",
		detail:
			prices.length > 0
				? `Création et modification sont libres. Déblocage : ${prices.join(" ou ")}.`
				: "Création et modification sont libres, mais le déblocage n’est pas encore en vente : le CV ne peut pas être téléchargé avec ce modèle pour le moment.",
	};
}
