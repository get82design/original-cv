import type { WithdrawalReceiptStatus, WithdrawalRequest } from "../../../generated/prisma/client";
import type { OrderKind } from "../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import { parisIsoDay, WITHDRAWAL_PRODUCT_LABELS } from "../../utils/withdrawal";
import { RateLimiter } from "../commons/rateLimit";
import { ConflictError } from "../errors";
import { sendWithdrawalReceiptEmail } from "../mail/mailService";
import type { SubmitWithdrawalInput } from "../schemas/withdrawal.schema";

/** Commandes proposées dans le formulaire : au-delà, l'achat se désigne à la main. */
const RECENT_ORDER_DAYS = 30;
const DAY_MS = 86_400_000;

/** 5 envois par IP et par heure (l'envoi déclenche un email). */
const submitLimiter = new RateLimiter(
	5,
	60 * 60 * 1000,
	"Trop de demandes envoyées. Réessayez dans une heure, ou envoyez votre déclaration par e-mail.",
);

export type WithdrawableOrder = {
	id: string;
	kind: OrderKind;
	productLabel: string;
	amountCents: number;
	paidAt: Date;
};

/** Réponse identique que la commande soit retrouvée ou non : elle ne révèle rien au visiteur. */
export type WithdrawalReceipt = {
	reference: string;
	receivedAt: Date;
	receiptStatus: WithdrawalReceiptStatus;
};

type LinkedOrder = { id: string; productLabel: string; paidAt: Date | null };

function isUniqueConstraint(err: unknown): boolean {
	return (
		!!err && typeof err === "object" && "code" in err && (err as { code: string }).code === "P2002"
	);
}

function sameEmail(a: string | null | undefined, b: string): boolean {
	return a?.trim().toLowerCase() === b.trim().toLowerCase();
}

export class WithdrawalService {
	constructor(
		private readonly mailer: typeof sendWithdrawalReceiptEmail = sendWithdrawalReceiptEmail,
		private readonly limiter: RateLimiter = submitLimiter,
	) {}

	/** Achats récents de l'utilisateur connecté, à choisir dans le formulaire. */
	async listMyOrders(userId: string, now = new Date()): Promise<WithdrawableOrder[]> {
		const rows = await prisma.order.findMany({
			where: {
				userId,
				status: { in: ["PAID", "PARTIALLY_REFUNDED"] },
				paidAt: { gte: new Date(now.getTime() - RECENT_ORDER_DAYS * DAY_MS) },
			},
			orderBy: { paidAt: "desc" },
			take: 50,
			select: { id: true, kind: true, productLabel: true, amountCents: true, paidAt: true },
		});
		return rows.flatMap((row) => (row.paidAt ? [{ ...row, paidAt: row.paidAt }] : []));
	}

	/**
	 * Enregistre la déclaration puis envoie l'accusé de réception.
	 * La demande est conservée dans tous les cas : commande introuvable, ou email en échec.
	 */
	async submit(
		input: SubmitWithdrawalInput,
		actor: { userId?: string | undefined; clientKey: string },
	): Promise<WithdrawalReceipt> {
		this.limiter.check(actor.clientKey || "unknown");

		const userId = await this.existingUserId(actor.userId);
		const order = await this.findOrder(input, userId);
		// Seul le propriétaire connecté voit le détail de sa commande ; un rapprochement fait pour
		// un visiteur reste interne (rien dans l'accusé ne doit confirmer que la commande existe).
		const chosen = userId && order && order.id === input.orderId ? order : null;
		const declaration = {
			firstName: input.firstName,
			lastName: input.lastName,
			email: input.email,
			productLabel:
				chosen?.productLabel ?? (input.product ? WITHDRAWAL_PRODUCT_LABELS[input.product] : null),
			purchaseDate: chosen?.paidAt ? parisIsoDay(chosen.paidAt) : (input.purchaseDate ?? null),
			purchaseReference: input.purchaseReference ?? input.orderId ?? null,
		};

		if (chosen) {
			// Même demande déjà en cours pour cette commande (page rechargée, second onglet…).
			const pending = await prisma.withdrawalRequest.findFirst({
				where: { userId, orderId: chosen.id, status: "PENDING", ...declaration },
				orderBy: { createdAt: "asc" },
			});
			if (pending) return this.replay(pending);
		}

		let created: WithdrawalRequest;
		try {
			created = await prisma.withdrawalRequest.create({
				data: {
					...declaration,
					idempotencyKey: input.idempotencyKey,
					userId,
					orderId: order?.id ?? null,
				},
			});
		} catch (err) {
			if (!isUniqueConstraint(err)) throw err;
			const existing = await prisma.withdrawalRequest.findUnique({
				where: { idempotencyKey: input.idempotencyKey },
			});
			if (!existing) throw err;
			const same = (Object.keys(declaration) as (keyof typeof declaration)[]).every(
				(key) => existing[key] === declaration[key],
			);
			if (!same) {
				throw new ConflictError(
					"WITHDRAWAL_KEY_REUSED",
					"Une demande a déjà été envoyée avec d'autres informations. Rechargez la page pour en faire une nouvelle.",
				);
			}
			return this.replay(existing);
		}
		return this.toReceipt(created, await this.sendReceipt(created));
	}

	/** Session encore ouverte sur un compte purgé : la demande est enregistrée sans compte. */
	private async existingUserId(userId: string | undefined): Promise<string | null> {
		if (!userId) return null;
		const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
		return user?.id ?? null;
	}

	/**
	 * Rapproche la déclaration d'une commande payée, sans jamais échouer.
	 * Connecté : ses propres commandes seulement. Visiteur : l'email de l'achat doit être celui
	 * déclaré, et une seule commande doit correspondre (sinon le rapprochement se fait en admin).
	 */
	private async findOrder(
		input: SubmitWithdrawalInput,
		userId: string | null,
	): Promise<LinkedOrder | null> {
		const candidates = await prisma.order.findMany({
			where: {
				status: { in: ["PAID", "PARTIALLY_REFUNDED", "REFUNDED"] },
				...(userId
					? { userId }
					: {
							OR: [
								{ customerEmail: { equals: input.email, mode: "insensitive" } },
								{ user: { email: { equals: input.email, mode: "insensitive" } } },
							],
						}),
			},
			orderBy: { createdAt: "desc" },
			take: 200,
			select: {
				id: true,
				kind: true,
				productLabel: true,
				paidAt: true,
				stripeSessionId: true,
				stripePaymentIntentId: true,
				customerEmail: true,
				user: { select: { email: true } },
			},
		});

		const reference = input.orderId ?? input.purchaseReference;
		const matches = candidates.filter((order) => {
			// `insensitive` passe par ILIKE : on revérifie l'égalité stricte (jokers `_` et `%`).
			if (
				!userId &&
				!sameEmail(order.customerEmail, input.email) &&
				!sameEmail(order.user?.email, input.email)
			) {
				return false;
			}
			if (reference) {
				return [order.id, order.stripeSessionId, order.stripePaymentIntentId].includes(reference);
			}
			return (
				order.kind === input.product &&
				order.paidAt !== null &&
				parisIsoDay(order.paidAt) === input.purchaseDate
			);
		});
		const [match] = matches;
		return match && matches.length === 1 ? match : null;
	}

	/** Demande déjà reçue : même réponse ; l'accusé n'est retenté que s'il avait échoué. */
	private async replay(row: WithdrawalRequest): Promise<WithdrawalReceipt> {
		if (row.receiptStatus !== "FAILED") return this.toReceipt(row, row.receiptStatus);
		const claimed = await prisma.withdrawalRequest.updateMany({
			where: { id: row.id, receiptStatus: "FAILED" },
			data: { receiptStatus: "PENDING" },
		});
		if (claimed.count === 0) return this.toReceipt(row, "PENDING");
		return this.toReceipt(row, await this.sendReceipt(row));
	}

	private async sendReceipt(row: WithdrawalRequest): Promise<WithdrawalReceiptStatus> {
		let sent = false;
		try {
			sent = await this.mailer({
				to: row.email ?? "",
				reference: row.id,
				firstName: row.firstName ?? "",
				lastName: row.lastName ?? "",
				productLabel: row.productLabel,
				purchaseDate: row.purchaseDate,
				purchaseReference: row.purchaseReference,
				receivedAt: row.createdAt,
			});
		} catch (err) {
			console.error("[withdrawalService.sendReceipt]", row.id, err);
		}
		const receiptStatus = sent ? "SENT" : "FAILED";
		try {
			await prisma.withdrawalRequest.update({
				where: { id: row.id },
				data: { receiptStatus, ...(sent ? { receiptSentAt: new Date() } : {}) },
			});
		} catch (err) {
			// La demande est déjà enregistrée : un statut d'accusé non écrit ne doit pas la masquer.
			console.error("[withdrawalService.sendReceipt] statut non enregistré", row.id, err);
		}
		return receiptStatus;
	}

	private toReceipt(
		row: WithdrawalRequest,
		receiptStatus: WithdrawalReceiptStatus,
	): WithdrawalReceipt {
		return { reference: row.id, receivedAt: row.createdAt, receiptStatus };
	}
}

export const withdrawalService = new WithdrawalService();
