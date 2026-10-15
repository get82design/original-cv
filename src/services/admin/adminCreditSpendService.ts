import type { Prisma } from "../../../generated/prisma/client";
import type { CreditSpendKind, CreditSpendMethod } from "../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import { type AdminDashboardPeriod, periodStart } from "./adminDashboardService";

export type AdminCreditSpendListItem = {
	id: string;
	createdAt: Date;
	kind: CreditSpendKind;
	method: CreditSpendMethod;
	creditsSpent: number;
	label: string;
	userId: string | null;
	userEmail: string | null;
};

/** Total par type de dépense, sur le filtre courant (période, recherche, type, solde). */
export type AdminCreditSpendBreakdown = {
	kind: CreditSpendKind;
	count: number;
	paidCredits: number;
	freeCredits: number;
};

export type AdminCreditSpendListResult = {
	items: AdminCreditSpendListItem[];
	total: number;
	page: number;
	pageSize: number;
	breakdown: AdminCreditSpendBreakdown[];
};

export class AdminCreditSpendService {
	async listSpends(input: {
		period?: AdminDashboardPeriod | undefined;
		kind?: CreditSpendKind | undefined;
		method?: CreditSpendMethod | undefined;
		search?: string | undefined;
		page?: number | undefined;
		pageSize?: number | undefined;
	}): Promise<AdminCreditSpendListResult> {
		const page = Math.max(1, input.page ?? 1);
		const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20));
		const search = input.search?.trim();
		const since = periodStart(input.period ?? "7d");

		const where: Prisma.CreditSpendWhereInput = {
			...(since ? { createdAt: { gte: since } } : {}),
			...(input.kind ? { kind: input.kind } : {}),
			...(input.method ? { method: input.method } : {}),
			...(search ? { user: { email: { contains: search, mode: "insensitive" } } } : {}),
		};

		const [total, rows, grouped] = await Promise.all([
			prisma.creditSpend.count({ where }),
			prisma.creditSpend.findMany({
				where,
				orderBy: { createdAt: "desc" },
				skip: (page - 1) * pageSize,
				take: pageSize,
				select: {
					id: true,
					createdAt: true,
					kind: true,
					method: true,
					creditsSpent: true,
					label: true,
					userId: true,
					user: { select: { email: true } },
				},
			}),
			prisma.creditSpend.groupBy({
				by: ["kind", "method"],
				where,
				_count: { _all: true },
				_sum: { creditsSpent: true },
			}),
		]);

		const byKind = new Map<CreditSpendKind, AdminCreditSpendBreakdown>();
		for (const row of grouped) {
			const entry = byKind.get(row.kind) ?? {
				kind: row.kind,
				count: 0,
				paidCredits: 0,
				freeCredits: 0,
			};
			entry.count += row._count._all;
			const credits = row._sum.creditsSpent ?? 0;
			if (row.method === "PAID") entry.paidCredits += credits;
			else entry.freeCredits += credits;
			byKind.set(row.kind, entry);
		}

		return {
			total,
			page,
			pageSize,
			breakdown: [...byKind.values()].sort((a, b) => a.kind.localeCompare(b.kind)),
			items: rows.map((row) => ({
				id: row.id,
				createdAt: row.createdAt,
				kind: row.kind,
				method: row.method,
				creditsSpent: row.creditsSpent,
				label: row.label,
				userId: row.userId,
				userEmail: row.user?.email ?? null,
			})),
		};
	}
}

export const adminCreditSpendService = new AdminCreditSpendService();
