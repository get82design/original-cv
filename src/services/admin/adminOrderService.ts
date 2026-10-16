import type { Prisma } from "../../../generated/prisma/client";
import type { OrderStatus } from "../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import { type AdminDashboardPeriod, periodStart } from "./adminDashboardService";

export type AdminOrderListItem = {
	id: string;
	createdAt: Date;
	paidAt: Date | null;
	status: OrderStatus;
	productLabel: string;
	amountCents: number;
	currency: string;
	refundedAmountCents: number;
	downloadCredits: number;
	freeDownloads: number;
	creditsReclaimed: number;
	freeReclaimed: number;
	stripeSessionId: string;
	stripePaymentIntentId: string | null;
	stripeDashboardUrl: string | null;
	userId: string | null;
	userEmail: string | null;
	/** Email saisi dans Checkout (impression sans compte) */
	customerEmail: string | null;
};

export type AdminOrderListResult = {
	items: AdminOrderListItem[];
	total: number;
	page: number;
	pageSize: number;
};

/** Lien Dashboard Stripe du paiement, sans exposer la clé secrète. */
export function stripePaymentDashboardUrl(paymentIntentId: string | null): string | null {
	if (!paymentIntentId) return null;
	const key = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
	const base = key.startsWith("sk_test_")
		? "https://dashboard.stripe.com/test/payments/"
		: "https://dashboard.stripe.com/payments/";
	return `${base}${paymentIntentId}`;
}

export class AdminOrderService {
	async listOrders(input: {
		period?: AdminDashboardPeriod | undefined;
		status?: OrderStatus | undefined;
		search?: string | undefined;
		page?: number | undefined;
		pageSize?: number | undefined;
	}): Promise<AdminOrderListResult> {
		const page = Math.max(1, input.page ?? 1);
		const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20));
		const search = input.search?.trim();
		const since = periodStart(input.period ?? "7d");

		const where: Prisma.OrderWhereInput = {
			...(since ? { createdAt: { gte: since } } : {}),
			...(input.status ? { status: input.status } : {}),
			...(search
				? {
						OR: [
							{ user: { email: { contains: search, mode: "insensitive" } } },
							{ customerEmail: { contains: search, mode: "insensitive" } },
						],
					}
				: {}),
		};

		const [total, rows] = await Promise.all([
			prisma.order.count({ where }),
			prisma.order.findMany({
				where,
				orderBy: { createdAt: "desc" },
				skip: (page - 1) * pageSize,
				take: pageSize,
				select: {
					id: true,
					createdAt: true,
					paidAt: true,
					status: true,
					productLabel: true,
					amountCents: true,
					currency: true,
					refundedAmountCents: true,
					downloadCredits: true,
					freeDownloads: true,
					creditsReclaimed: true,
					freeReclaimed: true,
					stripeSessionId: true,
					stripePaymentIntentId: true,
					userId: true,
					customerEmail: true,
					user: { select: { email: true } },
				},
			}),
		]);

		return {
			total,
			page,
			pageSize,
			items: rows.map((row) => ({
				id: row.id,
				createdAt: row.createdAt,
				paidAt: row.paidAt,
				status: row.status,
				productLabel: row.productLabel,
				amountCents: row.amountCents,
				currency: row.currency,
				refundedAmountCents: row.refundedAmountCents,
				downloadCredits: row.downloadCredits,
				freeDownloads: row.freeDownloads,
				creditsReclaimed: row.creditsReclaimed,
				freeReclaimed: row.freeReclaimed,
				stripeSessionId: row.stripeSessionId,
				stripePaymentIntentId: row.stripePaymentIntentId,
				stripeDashboardUrl: stripePaymentDashboardUrl(row.stripePaymentIntentId),
				userId: row.userId,
				userEmail: row.user?.email ?? null,
				customerEmail: row.customerEmail,
			})),
		};
	}
}

export const adminOrderService = new AdminOrderService();
