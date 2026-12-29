import type {
	OrderKind,
	OrderStatus,
	WithdrawalReceiptStatus,
	WithdrawalStatus,
} from "../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import { refundDeadline } from "../../utils/withdrawal";
import { NotFoundError } from "../errors";
import { stripePaymentDashboardUrl } from "./adminOrderService";
import { type SuggestedRefund, suggestRefund } from "./withdrawalRefund";

export type AdminWithdrawalItem = {
	id: string;
	createdAt: Date;
	/** Remboursement dû au plus tard à cette date (14 jours après réception) */
	refundDeadline: Date;
	overdue: boolean;
	status: WithdrawalStatus;
	processedAt: Date | null;
	receiptStatus: WithdrawalReceiptStatus;
	firstName: string | null;
	lastName: string | null;
	email: string | null;
	productLabel: string | null;
	purchaseDate: string | null;
	purchaseReference: string | null;
	userId: string | null;
	order: {
		id: string;
		kind: OrderKind;
		status: OrderStatus;
		productLabel: string;
		amountCents: number;
		paidAt: Date | null;
		termsVersion: string | null;
		stripeDashboardUrl: string | null;
	} | null;
	/** null = aucune commande liée, ou demande déjà close */
	suggestedRefund: SuggestedRefund | null;
};

const orderSelect = {
	id: true,
	userId: true,
	kind: true,
	status: true,
	templateId: true,
	productLabel: true,
	amountCents: true,
	downloadCredits: true,
	freeDownloads: true,
	paidAt: true,
	termsVersion: true,
	stripePaymentIntentId: true,
	user: { select: { downloadCredits: true } },
	guestPurchase: { select: { status: true, startedAt: true } },
} as const;

type OrderRow = {
	id: string;
	userId: string | null;
	kind: OrderKind;
	status: OrderStatus;
	templateId: string | null;
	amountCents: number;
	downloadCredits: number;
	freeDownloads: number;
	paidAt: Date | null;
	user: { downloadCredits: number } | null;
	guestPurchase: { status: string; startedAt: Date | null } | null;
};

export class AdminWithdrawalService {
	async list(input: {
		status?: WithdrawalStatus | undefined;
		page?: number | undefined;
		pageSize?: number | undefined;
		now?: Date | undefined;
	}): Promise<{ items: AdminWithdrawalItem[]; total: number; page: number; pageSize: number }> {
		const page = Math.max(1, input.page ?? 1);
		const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20));
		const now = input.now ?? new Date();
		const where = input.status ? { status: input.status } : {};

		const [total, rows] = await Promise.all([
			prisma.withdrawalRequest.count({ where }),
			prisma.withdrawalRequest.findMany({
				where,
				// À traiter : la plus ancienne d'abord (délai le plus proche).
				orderBy: { createdAt: input.status === "PENDING" ? "asc" : "desc" },
				skip: (page - 1) * pageSize,
				take: pageSize,
				include: { order: { select: orderSelect } },
			}),
		]);

		const items = await Promise.all(
			rows.map(async (row): Promise<AdminWithdrawalItem> => {
				const deadline = refundDeadline(row.createdAt);
				const pending = row.status === "PENDING";
				return {
					id: row.id,
					createdAt: row.createdAt,
					refundDeadline: deadline,
					overdue: pending && deadline < now,
					status: row.status,
					processedAt: row.processedAt,
					receiptStatus: row.receiptStatus,
					firstName: row.firstName,
					lastName: row.lastName,
					email: row.email,
					productLabel: row.productLabel,
					purchaseDate: row.purchaseDate,
					purchaseReference: row.purchaseReference,
					userId: row.userId,
					order: row.order
						? {
								id: row.order.id,
								kind: row.order.kind,
								status: row.order.status,
								productLabel: row.order.productLabel,
								amountCents: row.order.amountCents,
								paidAt: row.order.paidAt,
								termsVersion: row.order.termsVersion,
								stripeDashboardUrl: stripePaymentDashboardUrl(row.order.stripePaymentIntentId),
							}
						: null,
					suggestedRefund:
						pending && row.order ? await this.suggest(row.order, row.createdAt) : null,
				};
			}),
		);
		return { items, total, page, pageSize };
	}

	/** Suivi seulement : ne rembourse rien et ne reprend aucun crédit. */
	async updateStatus(id: string, status: WithdrawalStatus): Promise<{ ok: true }> {
		const row = await prisma.withdrawalRequest.findUnique({
			where: { id },
			select: { eraseContactOnClose: true },
		});
		if (!row) throw new NotFoundError("Demande de rétractation", id);
		const closed = status !== "PENDING";
		await prisma.withdrawalRequest.update({
			where: { id },
			data: {
				status,
				processedAt: closed ? new Date() : null,
				// Compte déjà purgé : les coordonnées n'étaient gardées que pour traiter la demande.
				...(closed && row.eraseContactOnClose
					? { firstName: null, lastName: null, email: null, purchaseReference: null }
					: {}),
			},
		});
		return { ok: true };
	}

	private async suggest(order: OrderRow, requestedAt: Date): Promise<SuggestedRefund> {
		const { userId, paidAt } = order;
		const usage = userId && paidAt ? await this.usageSince(userId, paidAt, order) : EMPTY_USAGE;
		return suggestRefund({
			kind: order.kind,
			status: order.status,
			amountCents: order.amountCents,
			paidAt,
			requestedAt,
			packOriginals: order.downloadCredits,
			packMinis: order.freeDownloads,
			originalsBalance: order.user?.downloadCredits ?? null,
			guestSupplyStarted:
				order.guestPurchase === null ||
				order.guestPurchase.status === "READY" ||
				order.guestPurchase.status === "RUNNING",
			...usage,
		});
	}

	private async usageSince(userId: string, since: Date, order: OrderRow) {
		const createdAt = { gte: since };
		const [downloads, ai, spends, otherOrders, adminLogs] = await Promise.all([
			prisma.downloadEvent.findMany({
				where: { userId, createdAt },
				select: { variant: true, templateId: true },
			}),
			prisma.aiEvent.findMany({
				where: { userId, createdAt, creditsSpent: { gt: 0 } },
				select: { paymentMethod: true, creditsSpent: true },
			}),
			prisma.creditSpend.findMany({
				where: { userId, createdAt },
				select: { method: true, creditsSpent: true },
			}),
			prisma.order.count({
				where: {
					userId,
					id: { not: order.id },
					downloadCredits: { gt: 0 },
					OR: [{ paidAt: createdAt }, { refundedAt: createdAt }],
				},
			}),
			prisma.adminCreditLog.count({ where: { targetUserId: userId, createdAt } }),
		]);

		const spent = (method: "PAID" | "FREE") =>
			ai.filter((e) => e.paymentMethod === method).reduce((n, e) => n + (e.creditsSpent ?? 0), 0) +
			spends.filter((e) => e.method === method).reduce((n, e) => n + e.creditsSpent, 0);

		return {
			originalsSpentSince:
				downloads.filter((d) => d.variant === "WITHOUT_LOGO").length + spent("PAID"),
			minisSpentSince: downloads.filter((d) => d.variant === "WITH_LOGO").length + spent("FREE"),
			balanceChangedSince: otherOrders + adminLogs > 0,
			templateDownloadsSince: downloads.filter(
				(d) => d.templateId === null || d.templateId === order.templateId,
			).length,
		};
	}
}

const EMPTY_USAGE = {
	originalsSpentSince: 0,
	minisSpentSince: 0,
	balanceChangedSince: false,
	templateDownloadsSince: 0,
};

export const adminWithdrawalService = new AdminWithdrawalService();
