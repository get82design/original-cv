import { prisma } from "../../../lib/prisma";
import { cvLimit } from "../commons/cvSlots";
import { NotFoundError } from "../errors";
import {
	computeProfileCompleteness,
	type DashboardActivity,
	mergeActivity,
	pickNextAction,
} from "./dashboardLogic";

/** Nombre d'événements du fil d'activité. */
export const DASHBOARD_ACTIVITY_LIMIT = 8;

export class DashboardService {
	/** Vue d'ensemble du compte : soldes, avancement du profil, prochaine action, activité récente. */
	async getSummary(userId: string) {
		const user = await prisma.user.findUnique({
			where: { id: userId },
			select: {
				name: true,
				downloadCredits: true,
				freeDownloadsRemaining: true,
				maxCvs: true,
				extraStorageSlots: true,
			},
		});
		if (!user) throw new NotFoundError("Utilisateur introuvable");

		const [profile, cvCount, downloadCount, downloads, aiResults, orders, spends] =
			await Promise.all([
				prisma.profile.findUnique({
					where: { userId },
					select: {
						firstName: true,
						phone: true,
						location: true,
						photo: true,
						description: { select: { id: true } },
						_count: {
							select: {
								experiences: true,
								educations: true,
								formations: true,
								skills: true,
								competences: true,
								languages: true,
							},
						},
					},
				}),
				prisma.cV.count({ where: { userId } }),
				prisma.downloadEvent.count({ where: { userId } }),
				prisma.downloadEvent.findMany({
					where: { userId },
					orderBy: { createdAt: "desc" },
					take: DASHBOARD_ACTIVITY_LIMIT,
					select: {
						id: true,
						createdAt: true,
						variant: true,
						cvId: true,
						cv: { select: { title: true } },
					},
				}),
				prisma.aiResult.findMany({
					where: { userId },
					orderBy: { createdAt: "desc" },
					take: DASHBOARD_ACTIVITY_LIMIT,
					select: {
						id: true,
						createdAt: true,
						title: true,
						cvId: true,
						cv: { select: { title: true } },
					},
				}),
				prisma.order.findMany({
					where: { userId, status: { in: ["PAID", "PARTIALLY_REFUNDED"] } },
					orderBy: { createdAt: "desc" },
					take: DASHBOARD_ACTIVITY_LIMIT,
					select: { id: true, createdAt: true, paidAt: true, productLabel: true },
				}),
				prisma.creditSpend.findMany({
					where: { userId },
					orderBy: { createdAt: "desc" },
					take: DASHBOARD_ACTIVITY_LIMIT,
					select: { id: true, createdAt: true, label: true },
				}),
			]);

		const completeness = profile
			? computeProfileCompleteness({
					hasContact: Boolean(profile.phone || profile.location || profile.photo),
					hasDescription: profile.description != null,
					experiences: profile._count.experiences,
					educations: profile._count.educations,
					formations: profile._count.formations,
					skillGroups: profile._count.skills,
					competenceGroups: profile._count.competences,
					languages: profile._count.languages,
				})
			: null;

		const activity = mergeActivity(
			[
				downloads.map(
					(d): DashboardActivity => ({
						id: `download:${d.id}`,
						type: "DOWNLOAD",
						at: d.createdAt,
						label:
							d.variant === "WITH_LOGO"
								? "PDF téléchargé (avec logo)"
								: "PDF téléchargé (sans logo)",
						cvId: d.cvId,
						cvTitle: d.cv?.title ?? null,
					}),
				),
				aiResults.map(
					(r): DashboardActivity => ({
						id: `ai:${r.id}`,
						type: "AI",
						at: r.createdAt,
						label: r.title,
						cvId: r.cvId,
						cvTitle: r.cv?.title ?? null,
					}),
				),
				orders.map(
					(o): DashboardActivity => ({
						id: `order:${o.id}`,
						type: "PURCHASE",
						at: o.paidAt ?? o.createdAt,
						label: o.productLabel,
						cvId: null,
						cvTitle: null,
					}),
				),
				spends.map(
					(s): DashboardActivity => ({
						id: `spend:${s.id}`,
						type: "PURCHASE",
						at: s.createdAt,
						label: s.label,
						cvId: null,
						cvTitle: null,
					}),
				),
			],
			DASHBOARD_ACTIVITY_LIMIT,
		);

		return {
			firstName: profile?.firstName ?? user.name ?? null,
			credits: {
				paid: user.downloadCredits,
				free: user.freeDownloadsRemaining,
			},
			cvQuota: { used: cvCount, limit: cvLimit(user) },
			profile: { exists: profile != null, completeness },
			nextAction: pickNextAction({
				hasProfile: profile != null,
				profilePercent: completeness?.percent ?? 0,
				cvCount,
				downloadCount,
			}),
			activity,
		};
	}
}

export const dashboardService = new DashboardService();
