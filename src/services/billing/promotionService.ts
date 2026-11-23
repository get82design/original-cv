import type { Prisma, Promotion } from "../../../generated/prisma/client";
import type { OrderKind } from "../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import { ValidationError } from "../errors";
import { computePrice, type PriceQuote } from "./promotionPricing";

/** Commandes qui consomment un plafond : les expirées et les remboursées intégralement le libèrent. */
/** Client Prisma ou transaction (le plafond est revérifié sous verrou à la création de la commande). */
type Db = typeof prisma | Prisma.TransactionClient;

const COUNTED_STATUSES = ["PENDING", "PAID", "PARTIALLY_REFUNDED"] as const;

export type PromotionQuoteInput = {
	kind: Exclude<OrderKind, "GUEST_PDF">;
	/** Pack ou template ; null pour un emplacement CV */
	itemId: string | null;
	listPriceCents: number;
	userId: string;
	/** Code saisi par l'utilisateur (jamais un montant) */
	code?: string | null | undefined;
	now?: Date | undefined;
	db?: Db | undefined;
};

export type PromotionQuote = PriceQuote & { promotionId: string | null };

/** Majuscules, sans espaces : « welcome 10 » et « WELCOME10 » désignent le même code. */
export function normalizePromoCode(raw: string): string {
	return raw.replace(/\s+/g, "").toUpperCase();
}

function isLive(promo: Promotion, now: Date): boolean {
	return (
		promo.isActive &&
		(!promo.startsAt || promo.startsAt <= now) &&
		(!promo.endsAt || promo.endsAt > now)
	);
}

function targets(promo: Promotion, kind: string, itemId: string | null): boolean {
	if (promo.targetKind && promo.targetKind !== kind) return false;
	if (promo.targetId && promo.targetId !== itemId) return false;
	return true;
}

export class PromotionService {
	/** Nombre d'utilisations qui comptent pour les plafonds : global, et pour ce compte. */
	private async usage(db: Db, promotionId: string, userId: string) {
		const [global, perUser] = await Promise.all([
			db.order.count({
				where: { promotionId, status: { in: [...COUNTED_STATUSES] } },
			}),
			db.order.count({
				where: { promotionId, userId, status: { in: [...COUNTED_STATUSES] } },
			}),
		]);
		return { global, perUser };
	}

	private async underCaps(
		db: Db,
		promo: Promotion,
		userId: string,
	): Promise<"ok" | "global" | "user"> {
		if (promo.maxRedemptions == null && promo.maxPerUser == null) return "ok";
		const { global, perUser } = await this.usage(db, promo.id, userId);
		if (promo.maxRedemptions != null && global >= promo.maxRedemptions) return "global";
		if (promo.maxPerUser != null && perUser >= promo.maxPerUser) return "user";
		return "ok";
	}

	/**
	 * Prix final d'un article pour ce compte. Les promos automatiques (article / site) dont le
	 * plafond est atteint sont ignorées sans bruit ; un code invalide lève une erreur explicite.
	 */
	async quote(input: PromotionQuoteInput): Promise<PromotionQuote> {
		const db = input.db ?? prisma;
		const now = input.now ?? new Date();
		const code = input.code?.trim() ? normalizePromoCode(input.code) : null;

		const candidates = await db.promotion.findMany({
			where: { isActive: true, scope: { in: ["ITEM", "SITE"] } },
		});
		const automatic: Promotion[] = [];
		for (const promo of candidates) {
			if (!isLive(promo, now) || !targets(promo, input.kind, input.itemId)) continue;
			if ((await this.underCaps(db, promo, input.userId)) === "ok") automatic.push(promo);
		}

		let codePromo: Promotion | null = null;
		if (code) {
			const found = await db.promotion.findUnique({ where: { code } });
			// Même message pour inconnu / désactivé / hors dates : on ne révèle pas l'existence d'un code.
			if (found?.scope !== "CODE" || !isLive(found, now)) {
				throw new ValidationError("Code promo invalide ou expiré");
			}
			if (!targets(found, input.kind, input.itemId)) {
				throw new ValidationError("Ce code ne s'applique pas à cet article");
			}
			const caps = await this.underCaps(db, found, input.userId);
			if (caps === "global") throw new ValidationError("Ce code n'est plus disponible");
			if (caps === "user") throw new ValidationError("Vous avez déjà utilisé ce code");
			codePromo = found;
		}

		const quote = computePrice({
			listPriceCents: input.listPriceCents,
			automatic,
			code: codePromo,
		});
		return { ...quote, promotionId: quote.promotion?.id ?? null };
	}

	/**
	 * Verrou par promo puis revérification des plafonds, dans la transaction qui crée la commande :
	 * deux Checkouts simultanés ne dépassent pas le plafond. À appeler avant `order.create`.
	 */
	async reserve(tx: Prisma.TransactionClient, promotionId: string, userId: string): Promise<void> {
		await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${promotionId}))`;
		const promo = await tx.promotion.findUnique({ where: { id: promotionId } });
		if (!promo?.isActive || (await this.underCaps(tx, promo, userId)) !== "ok") {
			throw new ValidationError("Cette promotion n'est plus disponible, réessayez");
		}
	}
}

export const promotionService = new PromotionService();
