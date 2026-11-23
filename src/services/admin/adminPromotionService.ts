import type {
	OrderKind,
	PromotionDiscountType,
	PromotionScope,
} from "../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import { normalizePromoCode } from "../billing/promotionService";
import { NotFoundError, ValidationError } from "../errors";

export type PromotionTargetKind = Exclude<OrderKind, "GUEST_PDF">;

export type PromotionState = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "INACTIVE";

export type PromotionStats = {
	/** Utilisations qui comptent pour les plafonds (en attente, payées, remb. partiel) */
	redemptions: number;
	/** Commandes payées avec cette promo (hors remboursement intégral) */
	paidOrders: number;
	/** Remise totale accordée sur ces commandes payées */
	discountCents: number;
	/** Encaissé sur ces commandes payées (après remise, avant remboursements) */
	revenueCents: number;
};

export type AdminPromotionItem = {
	id: string;
	name: string;
	scope: PromotionScope;
	discountType: PromotionDiscountType;
	discountValue: number;
	targetKind: PromotionTargetKind | null;
	targetId: string | null;
	/** Nom du pack / template visé */
	targetLabel: string | null;
	code: string | null;
	startsAt: Date | null;
	endsAt: Date | null;
	maxRedemptions: number | null;
	maxPerUser: number | null;
	isActive: boolean;
	state: PromotionState;
	stats: PromotionStats;
	createdAt: Date;
};

export type PromotionInput = {
	name: string;
	scope: PromotionScope;
	discountType: PromotionDiscountType;
	discountValue: number;
	targetKind?: PromotionTargetKind | null | undefined;
	targetId?: string | null | undefined;
	code?: string | null | undefined;
	startsAt?: Date | null | undefined;
	endsAt?: Date | null | undefined;
	maxRedemptions?: number | null | undefined;
	maxPerUser?: number | null | undefined;
	isActive?: boolean | undefined;
};

/** Patch partiel : le type de promo (`scope`) ne change pas après création. */
export type PromotionPatch = {
	[K in keyof Omit<PromotionInput, "scope">]?: PromotionInput[K] | undefined;
};

const CODE_PATTERN = /^[A-Z0-9_-]{3,40}$/;
const MAX_AMOUNT_CENTS = 100_000;

function isUniqueConstraint(err: unknown): boolean {
	return (
		!!err && typeof err === "object" && "code" in err && (err as { code: string }).code === "P2002"
	);
}

export function promotionState(
	p: { isActive: boolean; startsAt: Date | null; endsAt: Date | null },
	now = new Date(),
): PromotionState {
	if (!p.isActive) return "INACTIVE";
	if (p.endsAt && p.endsAt <= now) return "EXPIRED";
	if (p.startsAt && p.startsAt > now) return "SCHEDULED";
	return "ACTIVE";
}

export class AdminPromotionService {
	async list(): Promise<AdminPromotionItem[]> {
		const promos = await prisma.promotion.findMany({ orderBy: [{ createdAt: "desc" }] });
		if (promos.length === 0) return [];

		const ids = promos.map((p) => p.id);
		const grouped = await prisma.order.groupBy({
			by: ["promotionId", "status"],
			where: { promotionId: { in: ids } },
			_count: { _all: true },
			_sum: { discountCents: true, amountCents: true },
		});

		const [packs, templates] = await Promise.all([
			prisma.creditPack.findMany({
				where: {
					id: {
						in: promos.flatMap((p) =>
							p.targetKind === "CREDIT_PACK" && p.targetId ? [p.targetId] : [],
						),
					},
				},
				select: { id: true, name: true },
			}),
			prisma.cVTemplate.findMany({
				where: {
					id: {
						in: promos.flatMap((p) =>
							p.targetKind === "TEMPLATE_UNLOCK" && p.targetId ? [p.targetId] : [],
						),
					},
				},
				select: { id: true, name: true },
			}),
		]);
		const names = new Map([...packs, ...templates].map((x) => [x.id, x.name]));

		return promos.map((p) => {
			const stats: PromotionStats = {
				redemptions: 0,
				paidOrders: 0,
				discountCents: 0,
				revenueCents: 0,
			};
			for (const g of grouped) {
				if (g.promotionId !== p.id) continue;
				if (g.status === "PENDING" || g.status === "PAID" || g.status === "PARTIALLY_REFUNDED") {
					stats.redemptions += g._count._all;
				}
				if (g.status === "PAID" || g.status === "PARTIALLY_REFUNDED") {
					stats.paidOrders += g._count._all;
					stats.discountCents += g._sum.discountCents ?? 0;
					stats.revenueCents += g._sum.amountCents ?? 0;
				}
			}
			return {
				id: p.id,
				name: p.name,
				scope: p.scope,
				discountType: p.discountType,
				discountValue: p.discountValue,
				targetKind: p.targetKind as PromotionTargetKind | null,
				targetId: p.targetId,
				targetLabel: p.targetId ? (names.get(p.targetId) ?? null) : null,
				code: p.code,
				startsAt: p.startsAt,
				endsAt: p.endsAt,
				maxRedemptions: p.maxRedemptions,
				maxPerUser: p.maxPerUser,
				isActive: p.isActive,
				state: promotionState(p),
				stats,
				createdAt: p.createdAt,
			};
		});
	}

	async create(input: PromotionInput): Promise<{ id: string }> {
		const data = await this.normalize(input);
		try {
			const created = await prisma.promotion.create({ data });
			return { id: created.id };
		} catch (err) {
			if (isUniqueConstraint(err)) throw new ValidationError("Ce code promo existe déjà");
			throw err;
		}
	}

	async update(id: string, patch: PromotionPatch): Promise<{ id: string }> {
		const existing = await prisma.promotion.findUnique({ where: { id } });
		if (!existing) throw new NotFoundError("Promotion", id);

		const pick = <K extends keyof PromotionPatch>(key: K, current: PromotionInput[K]) =>
			patch[key] !== undefined ? patch[key] : current;
		const data = await this.normalize({
			name: pick("name", existing.name) as string,
			scope: existing.scope,
			discountType: pick("discountType", existing.discountType) as PromotionDiscountType,
			discountValue: pick("discountValue", existing.discountValue) as number,
			targetKind: pick("targetKind", existing.targetKind as PromotionTargetKind | null),
			targetId: pick("targetId", existing.targetId),
			code: pick("code", existing.code),
			startsAt: pick("startsAt", existing.startsAt),
			endsAt: pick("endsAt", existing.endsAt),
			maxRedemptions: pick("maxRedemptions", existing.maxRedemptions),
			maxPerUser: pick("maxPerUser", existing.maxPerUser),
			isActive: pick("isActive", existing.isActive) as boolean,
		});
		try {
			await prisma.promotion.update({ where: { id }, data });
		} catch (err) {
			if (isUniqueConstraint(err)) throw new ValidationError("Ce code promo existe déjà");
			throw err;
		}
		return { id };
	}

	/** Validation métier + forme normalisée à enregistrer. */
	private async normalize(input: PromotionInput) {
		const name = input.name.trim();
		if (!name) throw new ValidationError("Le nom de la promotion est requis");

		if (input.discountType === "PERCENT") {
			if (
				!Number.isInteger(input.discountValue) ||
				input.discountValue < 1 ||
				input.discountValue > 100
			) {
				throw new ValidationError("Le pourcentage doit être compris entre 1 et 100");
			}
		} else if (
			!Number.isInteger(input.discountValue) ||
			input.discountValue < 1 ||
			input.discountValue > MAX_AMOUNT_CENTS
		) {
			throw new ValidationError(
				"Le montant de la remise doit être compris entre 0,01 € et 1 000 €",
			);
		}

		const startsAt = input.startsAt ?? null;
		const endsAt = input.endsAt ?? null;
		if (startsAt && endsAt && endsAt <= startsAt) {
			throw new ValidationError("La date de fin doit être postérieure à la date de début");
		}
		for (const [label, v] of [
			["Le plafond global", input.maxRedemptions],
			["Le plafond par compte", input.maxPerUser],
		] as const) {
			if (v != null && (!Number.isInteger(v) || v < 1)) {
				throw new ValidationError(`${label} doit être un entier ≥ 1`);
			}
		}

		const { targetKind, targetId } = await this.normalizeTarget(input);

		let code: string | null = null;
		if (input.scope === "CODE") {
			code = normalizePromoCode(input.code ?? "");
			if (!CODE_PATTERN.test(code)) {
				throw new ValidationError(
					"Le code doit faire 3 à 40 caractères (lettres, chiffres, - et _)",
				);
			}
		} else if (input.code?.trim()) {
			throw new ValidationError("Seule une promotion de type code peut avoir un code");
		}

		return {
			name,
			scope: input.scope,
			discountType: input.discountType,
			discountValue: input.discountValue,
			targetKind,
			targetId,
			code,
			startsAt,
			endsAt,
			maxRedemptions: input.maxRedemptions ?? null,
			maxPerUser: input.maxPerUser ?? null,
			isActive: input.isActive ?? true,
		};
	}

	/**
	 * Périmètre : ITEM vise un article (pack / template précis, ou l'emplacement CV) ;
	 * SITE et CODE peuvent viser un type d'article, un article précis, ou tout le catalogue.
	 */
	private async normalizeTarget(input: PromotionInput) {
		const targetKind = input.targetKind ?? null;
		const targetId = input.targetId?.trim() || null;

		if (input.scope === "ITEM" && !targetKind) {
			throw new ValidationError("Une promotion sur un article doit viser un type d'article");
		}
		if (targetId && !targetKind) {
			throw new ValidationError("Un article précis nécessite son type");
		}
		if (targetKind === "CV_SLOT") {
			if (targetId) throw new ValidationError("L'emplacement CV n'a pas d'identifiant d'article");
			return { targetKind, targetId: null };
		}
		if (input.scope === "ITEM" && !targetId) {
			throw new ValidationError(
				"Une promotion sur un article doit viser un pack ou un modèle précis",
			);
		}
		if (targetKind && targetId) {
			const found =
				targetKind === "CREDIT_PACK"
					? await prisma.creditPack.findUnique({ where: { id: targetId }, select: { id: true } })
					: await prisma.cVTemplate.findUnique({ where: { id: targetId }, select: { id: true } });
			if (!found) throw new ValidationError("L'article visé est introuvable");
		}
		return { targetKind, targetId };
	}
}

export const adminPromotionService = new AdminPromotionService();
