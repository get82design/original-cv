import { prisma } from "../../../lib/prisma";
import { getCvSlotOffer } from "../commons/cvSlots";
import { NotFoundError, ValidationError } from "../errors";
import { promotionService } from "./promotionService";

/** Prix affiché à l'utilisateur : calculé ici, jamais fourni par le client. */
export type PriceQuoteView = {
	listPriceCents: number;
	finalPriceCents: number;
	discountCents: number;
	/** Libellé de la promo retenue (null = prix catalogue) */
	promotionName: string | null;
	/** Code saisi mais battu par une promo automatique plus avantageuse */
	codeIgnored: boolean;
};

export type PackQuoteView = PriceQuoteView & {
	packId: string;
	/** Code refusé pour ce pack (périmètre, plafond…) ; le prix est alors celui sans code. */
	codeError: string | null;
};

export type QuoteItemInput =
	| { kind: "CREDIT_PACK"; itemId: string; code?: string | undefined }
	| { kind: "TEMPLATE_UNLOCK"; itemId: string; code?: string | undefined }
	| { kind: "CV_SLOT"; itemId?: undefined; code?: string | undefined };

function toView(quote: Awaited<ReturnType<typeof promotionService.quote>>): PriceQuoteView {
	return {
		listPriceCents: quote.listPriceCents,
		finalPriceCents: quote.finalPriceCents,
		discountCents: quote.discountCents,
		promotionName: quote.promotion?.name ?? null,
		codeIgnored: quote.codeIgnored,
	};
}

export class PriceQuoteService {
	/** Prix catalogue lu en base : pack, template premium ou emplacement CV. */
	private async listPrice(input: QuoteItemInput): Promise<number> {
		if (input.kind === "CV_SLOT") return (await getCvSlotOffer()).priceCents;

		if (input.kind === "CREDIT_PACK") {
			const pack = await prisma.creditPack.findUnique({ where: { id: input.itemId } });
			if (!pack) throw new NotFoundError("Pack de crédits", input.itemId);
			if (!pack.isActive) throw new ValidationError("Ce pack n'est pas disponible à l'achat");
			return pack.priceCents;
		}

		const template = await prisma.cVTemplate.findUnique({
			where: { id: input.itemId },
			select: { isActive: true, isPremium: true, priceCents: true },
		});
		if (!template?.isActive || !template.isPremium || !template.priceCents) {
			throw new ValidationError("Ce modèle n'est pas disponible à l'achat");
		}
		return template.priceCents;
	}

	/** Prix d'un article pour ce compte ; un code invalide lève une erreur explicite. */
	async quoteItem(userId: string, input: QuoteItemInput): Promise<PriceQuoteView> {
		const quote = await promotionService.quote({
			kind: input.kind,
			itemId: input.itemId ?? null,
			listPriceCents: await this.listPrice(input),
			userId,
			code: input.code,
		});
		return toView(quote);
	}

	/**
	 * Prix de tous les packs en vente. Un code refusé pour un pack n'empêche pas les autres :
	 * il est signalé sur ce pack et le prix retombe sur celui sans code.
	 */
	async quotePacks(userId: string, code?: string): Promise<PackQuoteView[]> {
		const packs = await prisma.creditPack.findMany({
			where: { isActive: true, stripePriceId: { not: null } },
			select: { id: true, priceCents: true },
		});
		return Promise.all(
			packs.map(async (pack) => {
				const base = {
					kind: "CREDIT_PACK" as const,
					itemId: pack.id,
					listPriceCents: pack.priceCents,
					userId,
				};
				try {
					const quote = await promotionService.quote({ ...base, code });
					return { packId: pack.id, codeError: null, ...toView(quote) };
				} catch (err) {
					if (!(err instanceof ValidationError)) throw err;
					const quote = await promotionService.quote(base);
					return { packId: pack.id, codeError: err.message, ...toView(quote) };
				}
			}),
		);
	}
}

export const priceQuoteService = new PriceQuoteService();
