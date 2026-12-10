import { z } from "zod";
import type { AccountDeletionEventType } from "../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";

export const adminDashboardPeriodSchema = z.enum(["1d", "7d", "30d", "90d", "365d", "all"]);
export type AdminDashboardPeriod = z.infer<typeof adminDashboardPeriodSchema>;

const CONNECTED_WINDOW_MS = 15 * 60 * 1000;

const PERIOD_MS: Record<Exclude<AdminDashboardPeriod, "all">, number> = {
	"1d": 24 * 60 * 60 * 1000,
	"7d": 7 * 24 * 60 * 60 * 1000,
	"30d": 30 * 24 * 60 * 60 * 1000,
	"90d": 90 * 24 * 60 * 60 * 1000,
	"365d": 365 * 24 * 60 * 60 * 1000,
};

/** `null` = depuis toujours (pas de borne basse). */
export function periodStart(period: AdminDashboardPeriod, now = new Date()): Date | null {
	if (period === "all") return null;
	return new Date(now.getTime() - PERIOD_MS[period]);
}

/**
 * Fenêtre immédiatement précédente, même durée.
 * Ex. période 7j courante → [now−14j, now−7j).
 * `null` si période = all.
 */
export function previousPeriodWindow(
	period: AdminDashboardPeriod,
	now = new Date(),
): { start: Date; end: Date } | null {
	if (period === "all") return null;
	const duration = PERIOD_MS[period];
	return {
		start: new Date(now.getTime() - 2 * duration),
		end: new Date(now.getTime() - duration),
	};
}

export type AdminUserStats = {
	ready: true;
	newCount: number;
	activeCount: number;
	connectedCount: number;
	/** Écart vs période précédente ; `null` si période = all */
	newCountDelta: number | null;
	activeCountDelta: number | null;
};

export type AdminTopTemplate = {
	templateId: string;
	name: string;
	/** Unlocks / achats sur la période */
	unlockCount: number;
	/** CV créés avec ce modèle sur la période */
	cvCount: number;
	/** Téléchargements de ce modèle sur la période */
	downloadCount: number;
	/** Moyenne (unlocks + CV + DL) / 3 */
	popularityScore: number;
};

export type AdminTopColor = {
	name: string;
	/** Shade Tailwind stockée en base Color.primary (ex. "-600") */
	primary: string | null;
	cvCount: number;
	downloadCount: number;
	/** Popularité = (cvCount + downloadCount) / 2 */
	popularityScore: number;
};

/** Ancien top (période précédente) — noms seulement côté UI */
export type AdminPreviousTopTemplate = {
	templateId: string;
	name: string;
};

export type AdminPreviousTopColor = {
	name: string;
	primary: string | null;
};

export type AdminCvStats = {
	ready: true;
	createdCount: number;
	existingCount: number;
	templatesUsed: number;
	/** Écart vs période précédente ; `null` si période = all */
	createdCountDelta: number | null;
	templatesUsedDelta: number | null;
	topTemplates: AdminTopTemplate[];
	topColors: AdminTopColor[];
	/** `null` si période = all */
	previousTopTemplates: AdminPreviousTopTemplate[] | null;
	previousTopColors: AdminPreviousTopColor[] | null;
};

type DateWindow = { start: Date | null; end: Date | null };

function dateInWindow(start: Date | null, end: Date | null): { gte?: Date; lt?: Date } | undefined {
	if (!start && !end) return undefined;
	return {
		...(start ? { gte: start } : {}),
		...(end ? { lt: end } : {}),
	};
}

export type AdminDownloadStats = {
	ready: true;
	/** Totaux sur la période sélectionnée */
	withLogo: number;
	withoutLogo: number;
	total: number;
	/** Totaux depuis toujours (hors filtre période) */
	withLogoAllTime: number;
	withoutLogoAllTime: number;
	/** Écart vs période précédente ; `null` si période = all */
	withLogoDelta: number | null;
	withoutLogoDelta: number | null;
};

export type AdminAiStats = {
	ready: true;
	total: number;
	importCv: number;
	reviewCv: number;
	rewriteSection: number;
	coverLetter: number;
	matchJob: number;
	matchRomeFiche: number;
	uniqueUsers: number;
	totalAllTime: number;
	/** Écart vs période précédente ; `null` si période = all */
	totalDelta: number | null;
	importCvDelta: number | null;
	reviewCvDelta: number | null;
	rewriteSectionDelta: number | null;
	coverLetterDelta: number | null;
	matchJobDelta: number | null;
	matchRomeFicheDelta: number | null;
	uniqueUsersDelta: number | null;
};

export type AdminApiErrorStats = {
	ready: true;
	total: number;
	internalServerError: number;
	tooManyRequests: number;
	timeout: number;
	uniqueUsers: number;
	totalAllTime: number;
	/** Écart vs période précédente ; `null` si période = all */
	totalDelta: number | null;
	internalServerErrorDelta: number | null;
	tooManyRequestsDelta: number | null;
	timeoutDelta: number | null;
	uniqueUsersDelta: number | null;
};

/** Suppressions de compte — agrégats anonymes (`AccountDeletionEvent`, aucun lien vers un utilisateur). */
export type AdminAccountDeletionStats = {
	ready: true;
	/** Demandes de suppression sur la période */
	requested: number;
	/** Demandes annulées (réactivation) sur la période */
	restored: number;
	/** Comptes purgés définitivement sur la période */
	purged: number;
	/** Totaux depuis toujours (hors filtre période) */
	requestedAllTime: number;
	restoredAllTime: number;
	purgedAllTime: number;
	/** Écart vs période précédente ; `null` si période = all */
	requestedDelta: number | null;
};

export type AdminSalesStats = {
	ready: true;
	/** Somme des montants payés sur la période, nette des remboursements de ces commandes */
	revenueCents: number;
	ordersCount: number;
	refundedCents: number;
	/** Écart vs période précédente ; `null` si période = all */
	revenueCentsDelta: number | null;
	ordersCountDelta: number | null;
	refundedCentsDelta: number | null;
};

export type AdminFunnelStepKey = "signup" | "profile" | "cv" | "download" | "purchase";

export type AdminFunnelStep = {
	key: AdminFunnelStepKey;
	/** Utilisateurs de la cohorte ayant atteint l'étape (à n'importe quel moment). */
	count: number;
	/** % de la cohorte d'inscrits ; `null` si la cohorte est vide. */
	rateFromSignup: number | null;
	/** % de l'étape précédente ; `null` pour l'inscription ou si l'étape précédente est vide. */
	rateFromPrevious: number | null;
};

/** Funnel par cohorte : les inscrits de la période, suivis jusqu'à aujourd'hui. */
export type AdminFunnelStats = {
	ready: true;
	steps: AdminFunnelStep[];
	/** Branche hors parcours : inscrits de la cohorte ayant utilisé l'IA. */
	ai: { count: number; rateFromSignup: number | null };
	/** Écart du nombre d'inscrits vs période précédente ; `null` si période = all */
	signupsDelta: number | null;
};

/** Funnel ventilé par source d'acquisition : mêmes cohortes que le funnel, une ligne par source. */
export type AdminAcquisitionRow = {
	/** `null` = source inconnue (pas d'UTM ni de referrer à l'inscription). */
	source: string | null;
	signups: number;
	downloads: number;
	purchases: number;
};

export type AdminAcquisitionStats = {
	ready: true;
	rows: AdminAcquisitionRow[];
};

/** Nombre de sources affichées ; le reste est regroupé dans « Autres ». */
const ACQUISITION_TOP_SOURCES = 8;

const PAID_ORDER_STATUSES = ["PAID", "REFUNDED", "PARTIALLY_REFUNDED"] as const;

function percent(part: number, total: number): number | null {
	if (total <= 0) return null;
	return Math.round((part / total) * 1000) / 10;
}

async function aggregatePaidOrders(paidAt?: { gte: Date; lt?: Date }) {
	const agg = await prisma.order.aggregate({
		where: {
			status: { in: [...PAID_ORDER_STATUSES] },
			...(paidAt ? { paidAt } : {}),
		},
		_sum: { amountCents: true, refundedAmountCents: true },
		_count: { _all: true },
	});
	const amountCents = agg._sum.amountCents ?? 0;
	const refundedCents = agg._sum.refundedAmountCents ?? 0;
	return {
		revenueCents: amountCents - refundedCents,
		ordersCount: agg._count._all,
		refundedCents,
	};
}

export class AdminDashboardService {
	async getUserStats(period: AdminDashboardPeriod, now = new Date()): Promise<AdminUserStats> {
		const since = periodStart(period, now);
		const previous = previousPeriodWindow(period, now);
		const connectedSince = new Date(now.getTime() - CONNECTED_WINDOW_MS);

		const [newCount, activeCount, connectedCount, prevNewCount, prevActiveCount] =
			await Promise.all([
				prisma.user.count({
					where: since ? { createdAt: { gte: since } } : {},
				}),
				prisma.user.count({
					where: since ? { lastLoginAt: { gte: since } } : { lastLoginAt: { not: null } },
				}),
				prisma.user.count({
					where: { lastLoginAt: { gte: connectedSince } },
				}),
				previous
					? prisma.user.count({
							where: {
								createdAt: { gte: previous.start, lt: previous.end },
							},
						})
					: Promise.resolve(null),
				previous
					? prisma.user.count({
							where: {
								lastLoginAt: { gte: previous.start, lt: previous.end },
							},
						})
					: Promise.resolve(null),
			]);

		return {
			ready: true,
			newCount,
			activeCount,
			connectedCount,
			newCountDelta: prevNewCount === null ? null : newCount - prevNewCount,
			activeCountDelta: prevActiveCount === null ? null : activeCount - prevActiveCount,
		};
	}

	async getAccountDeletionStats(
		period: AdminDashboardPeriod,
		now = new Date(),
	): Promise<AdminAccountDeletionStats> {
		const since = periodStart(period, now);
		const previous = previousPeriodWindow(period, now);

		const countByType = async (type: AccountDeletionEventType, window: DateWindow | null) => {
			const createdAt = window ? dateInWindow(window.start, window.end) : undefined;
			return prisma.accountDeletionEvent.count({
				where: { type, ...(createdAt ? { createdAt } : {}) },
			});
		};
		const current: DateWindow = { start: since, end: null };

		const [requested, restored, purged, requestedAllTime, restoredAllTime, purgedAllTime, prev] =
			await Promise.all([
				countByType("REQUESTED", current),
				countByType("RESTORED", current),
				countByType("PURGED", current),
				countByType("REQUESTED", null),
				countByType("RESTORED", null),
				countByType("PURGED", null),
				previous ? countByType("REQUESTED", previous) : Promise.resolve(null),
			]);

		return {
			ready: true,
			requested,
			restored,
			purged,
			requestedAllTime,
			restoredAllTime,
			purgedAllTime,
			requestedDelta: prev === null ? null : requested - prev,
		};
	}

	async getCvStats(period: AdminDashboardPeriod, now = new Date()): Promise<AdminCvStats> {
		const since = periodStart(period, now);
		const previous = previousPeriodWindow(period, now);
		const currentWindow: DateWindow = { start: since, end: null };
		const previousWindow: DateWindow | null = previous
			? { start: previous.start, end: previous.end }
			: null;

		const createdWhere = dateInWindow(currentWindow.start, currentWindow.end);
		const unlockWhere = dateInWindow(currentWindow.start, currentWindow.end);
		const previousDateWhere = previousWindow
			? dateInWindow(previousWindow.start, previousWindow.end)
			: undefined;

		const [
			createdCount,
			existingCount,
			templateGroups,
			unlockGroups,
			downloadGroups,
			prevTemplateGroups,
			prevUnlockGroups,
			prevDownloadGroups,
			colorGroups,
			downloadColorGroups,
			prevColorGroups,
			prevDownloadColorGroups,
		] = await Promise.all([
			prisma.cV.count({
				where: createdWhere ? { createdAt: createdWhere } : {},
			}),
			prisma.cV.count(),
			prisma.cV.groupBy({
				by: ["templateId"],
				where: createdWhere ? { createdAt: createdWhere } : {},
				_count: { _all: true },
			}),
			prisma.unlockedTemplate.groupBy({
				by: ["templateId"],
				where: unlockWhere ? { unlockedAt: unlockWhere } : {},
				_count: { _all: true },
			}),
			prisma.downloadEvent.groupBy({
				by: ["templateId"],
				where: {
					...(createdWhere ? { createdAt: createdWhere } : {}),
					templateId: { not: null },
				},
				_count: { _all: true },
			}),
			previousDateWhere
				? prisma.cV.groupBy({
						by: ["templateId"],
						where: {
							createdAt: previousDateWhere,
						},
						_count: { _all: true },
					})
				: Promise.resolve([]),
			previousDateWhere
				? prisma.unlockedTemplate.groupBy({
						by: ["templateId"],
						where: {
							unlockedAt: previousDateWhere,
						},
						_count: { _all: true },
					})
				: Promise.resolve([]),
			previousDateWhere
				? prisma.downloadEvent.groupBy({
						by: ["templateId"],
						where: {
							createdAt: previousDateWhere,
							templateId: { not: null },
						},
						_count: { _all: true },
					})
				: Promise.resolve([]),
			prisma.cV.groupBy({
				by: ["primaryColorName"],
				where: {
					...(createdWhere ? { createdAt: createdWhere } : {}),
					primaryColorName: { not: null },
				},
				_count: { _all: true },
			}),
			prisma.downloadEvent.groupBy({
				by: ["primaryColorName"],
				where: {
					...(createdWhere ? { createdAt: createdWhere } : {}),
					primaryColorName: { not: null },
				},
				_count: { _all: true },
			}),
			previousDateWhere
				? prisma.cV.groupBy({
						by: ["primaryColorName"],
						where: {
							createdAt: previousDateWhere,
							primaryColorName: { not: null },
						},
						_count: { _all: true },
					})
				: Promise.resolve([]),
			previousDateWhere
				? prisma.downloadEvent.groupBy({
						by: ["primaryColorName"],
						where: {
							createdAt: previousDateWhere,
							primaryColorName: { not: null },
						},
						_count: { _all: true },
					})
				: Promise.resolve([]),
		]);

		const rankTemplates = (
			cvGroups: typeof templateGroups,
			uGroups: typeof unlockGroups,
			dGroups: typeof downloadGroups,
		) => {
			const cvById = new Map(cvGroups.map((g) => [g.templateId, g._count._all]));
			const unlockById = new Map(uGroups.map((g) => [g.templateId, g._count._all]));
			const downloadsById = new Map(
				dGroups
					.filter((g) => g.templateId != null)
					.map((g) => [g.templateId as string, g._count._all]),
			);
			const allTemplateIds = new Set([
				...cvById.keys(),
				...unlockById.keys(),
				...downloadsById.keys(),
			]);
			const ranked = [...allTemplateIds].map((templateId) => {
				const unlockCount = unlockById.get(templateId) ?? 0;
				const cvCount = cvById.get(templateId) ?? 0;
				const downloadCount = downloadsById.get(templateId) ?? 0;
				return {
					templateId,
					unlockCount,
					cvCount,
					downloadCount,
					popularityScore: (unlockCount + cvCount + downloadCount) / 3,
				};
			});
			ranked.sort((a, b) => {
				const diff = b.popularityScore - a.popularityScore;
				if (diff !== 0) return diff;
				return b.cvCount - a.cvCount;
			});
			return ranked.slice(0, 5);
		};

		const rankColors = (
			cvColorGroups: typeof colorGroups,
			dlColorGroups: typeof downloadColorGroups,
		) => {
			const cvByColor = new Map(
				cvColorGroups
					.filter((g) => g.primaryColorName != null)
					.map((g) => [g.primaryColorName as string, g._count._all]),
			);
			const dlByColor = new Map(
				dlColorGroups
					.filter((g) => g.primaryColorName != null)
					.map((g) => [g.primaryColorName as string, g._count._all]),
			);
			return [...new Set([...cvByColor.keys(), ...dlByColor.keys()])]
				.map((name) => {
					const cvCount = cvByColor.get(name) ?? 0;
					const downloadCount = dlByColor.get(name) ?? 0;
					return {
						name,
						cvCount,
						downloadCount,
						popularityScore: (cvCount + downloadCount) / 2,
					};
				})
				.sort((a, b) => {
					const diff = b.popularityScore - a.popularityScore;
					if (diff !== 0) return diff;
					return a.name.localeCompare(b.name, "fr");
				})
				.slice(0, 5);
		};

		const topGroups = rankTemplates(templateGroups, unlockGroups, downloadGroups);
		const prevTopGroups = previousWindow
			? rankTemplates(prevTemplateGroups, prevUnlockGroups, prevDownloadGroups)
			: null;
		const topColorGroups = rankColors(colorGroups, downloadColorGroups);
		const prevTopColorGroups = previousWindow
			? rankColors(prevColorGroups, prevDownloadColorGroups)
			: null;

		const allTemplateIdsForNames = [
			...topGroups.map((g) => g.templateId),
			...(prevTopGroups?.map((g) => g.templateId) ?? []),
		];
		const uniqueTemplateIds = [...new Set(allTemplateIdsForNames)];
		const templates =
			uniqueTemplateIds.length === 0
				? ([] as Array<{ id: string; name: string }>)
				: await prisma.cVTemplate.findMany({
						where: { id: { in: uniqueTemplateIds } },
						select: { id: true, name: true },
					});
		const nameById = new Map(templates.map((t) => [t.id, t.name]));

		const topTemplates: AdminTopTemplate[] = topGroups.map((g) => ({
			templateId: g.templateId,
			name: nameById.get(g.templateId) ?? g.templateId,
			unlockCount: g.unlockCount,
			cvCount: g.cvCount,
			downloadCount: g.downloadCount,
			popularityScore: g.popularityScore,
		}));
		const previousTopTemplates: AdminPreviousTopTemplate[] | null = prevTopGroups
			? prevTopGroups.map((g) => ({
					templateId: g.templateId,
					name: nameById.get(g.templateId) ?? g.templateId,
				}))
			: null;

		const allColorNames = [
			...topColorGroups.map((g) => g.name),
			...(prevTopColorGroups?.map((g) => g.name) ?? []),
		];
		const uniqueColorNames = [...new Set(allColorNames)];
		const colorRows =
			uniqueColorNames.length === 0
				? []
				: await prisma.color.findMany({
						where: { name: { in: uniqueColorNames } },
						select: { name: true, primary: true },
					});
		const shadeByName = new Map(colorRows.map((c) => [c.name, c.primary]));

		const topColors: AdminTopColor[] = topColorGroups.map((g) => ({
			name: g.name,
			primary: shadeByName.get(g.name) ?? null,
			cvCount: g.cvCount,
			downloadCount: g.downloadCount,
			popularityScore: g.popularityScore,
		}));
		const previousTopColors: AdminPreviousTopColor[] | null = prevTopColorGroups
			? prevTopColorGroups.map((g) => ({
					name: g.name,
					primary: shadeByName.get(g.name) ?? null,
				}))
			: null;

		const templatesUsed = templateGroups.length;
		const prevCreatedCount = previousWindow
			? prevTemplateGroups.reduce((sum, g) => sum + g._count._all, 0)
			: null;
		const prevTemplatesUsed = previousWindow ? prevTemplateGroups.length : null;

		return {
			ready: true,
			createdCount,
			existingCount,
			templatesUsed,
			createdCountDelta: prevCreatedCount === null ? null : createdCount - prevCreatedCount,
			templatesUsedDelta: prevTemplatesUsed === null ? null : templatesUsed - prevTemplatesUsed,
			topTemplates,
			topColors,
			previousTopTemplates,
			previousTopColors,
		};
	}

	async getDownloadStats(
		period: AdminDashboardPeriod,
		now = new Date(),
	): Promise<AdminDownloadStats> {
		const since = periodStart(period, now);
		const previous = previousPeriodWindow(period, now);
		const whereBase = since ? { createdAt: { gte: since } } : {};

		const [
			withLogo,
			withoutLogo,
			withLogoAllTime,
			withoutLogoAllTime,
			prevWithLogo,
			prevWithoutLogo,
		] = await Promise.all([
			prisma.downloadEvent.count({
				where: { ...whereBase, variant: "WITH_LOGO" },
			}),
			prisma.downloadEvent.count({
				where: { ...whereBase, variant: "WITHOUT_LOGO" },
			}),
			prisma.downloadEvent.count({
				where: { variant: "WITH_LOGO" },
			}),
			prisma.downloadEvent.count({
				where: { variant: "WITHOUT_LOGO" },
			}),
			previous
				? prisma.downloadEvent.count({
						where: {
							variant: "WITH_LOGO",
							createdAt: { gte: previous.start, lt: previous.end },
						},
					})
				: Promise.resolve(null),
			previous
				? prisma.downloadEvent.count({
						where: {
							variant: "WITHOUT_LOGO",
							createdAt: { gte: previous.start, lt: previous.end },
						},
					})
				: Promise.resolve(null),
		]);

		return {
			ready: true,
			withLogo,
			withoutLogo,
			total: withLogo + withoutLogo,
			withLogoAllTime,
			withoutLogoAllTime,
			withLogoDelta: prevWithLogo === null ? null : withLogo - prevWithLogo,
			withoutLogoDelta: prevWithoutLogo === null ? null : withoutLogo - prevWithoutLogo,
		};
	}

	async getAiStats(period: AdminDashboardPeriod, now = new Date()): Promise<AdminAiStats> {
		const since = periodStart(period, now);
		const previous = previousPeriodWindow(period, now);
		const whereBase = since ? { createdAt: { gte: since } } : {};
		const prevWhere = previous ? { createdAt: { gte: previous.start, lt: previous.end } } : null;

		const countByFeature = (
			rows: Array<{ feature: string; _count: { _all: number } }>,
			feature: string,
		) => rows.find((r) => r.feature === feature)?._count._all ?? 0;

		const [featureRows, totalAllTime, uniqueGroups, prevFeatureRows, prevUniqueGroups] =
			await Promise.all([
				prisma.aiEvent.groupBy({
					by: ["feature"],
					where: whereBase,
					_count: { _all: true },
				}),
				prisma.aiEvent.count(),
				prisma.aiEvent.groupBy({
					by: ["userId"],
					where: {
						...whereBase,
						userId: { not: null },
					},
				}),
				prevWhere
					? prisma.aiEvent.groupBy({
							by: ["feature"],
							where: prevWhere,
							_count: { _all: true },
						})
					: Promise.resolve(null),
				prevWhere
					? prisma.aiEvent.groupBy({
							by: ["userId"],
							where: {
								...prevWhere,
								userId: { not: null },
							},
						})
					: Promise.resolve(null),
			]);

		const importCv = countByFeature(featureRows, "IMPORT_CV");
		const reviewCv = countByFeature(featureRows, "REVIEW_CV");
		const rewriteSection = countByFeature(featureRows, "REWRITE_SECTION");
		const coverLetter = countByFeature(featureRows, "COVER_LETTER");
		const matchJob = countByFeature(featureRows, "MATCH_JOB");
		const matchRomeFiche = countByFeature(featureRows, "MATCH_ROME_FICHE");
		const total = importCv + reviewCv + rewriteSection + coverLetter + matchJob + matchRomeFiche;
		const uniqueUsers = uniqueGroups.length;

		const prevImportCv = prevFeatureRows ? countByFeature(prevFeatureRows, "IMPORT_CV") : null;
		const prevReviewCv = prevFeatureRows ? countByFeature(prevFeatureRows, "REVIEW_CV") : null;
		const prevRewriteSection = prevFeatureRows
			? countByFeature(prevFeatureRows, "REWRITE_SECTION")
			: null;
		const prevCoverLetter = prevFeatureRows
			? countByFeature(prevFeatureRows, "COVER_LETTER")
			: null;
		const prevMatchJob = prevFeatureRows ? countByFeature(prevFeatureRows, "MATCH_JOB") : null;
		const prevMatchRomeFiche = prevFeatureRows
			? countByFeature(prevFeatureRows, "MATCH_ROME_FICHE")
			: null;
		const prevTotal =
			prevImportCv === null ||
			prevReviewCv === null ||
			prevRewriteSection === null ||
			prevCoverLetter === null ||
			prevMatchJob === null ||
			prevMatchRomeFiche === null
				? null
				: prevImportCv +
					prevReviewCv +
					prevRewriteSection +
					prevCoverLetter +
					prevMatchJob +
					prevMatchRomeFiche;
		const prevUniqueUsers = prevUniqueGroups === null ? null : prevUniqueGroups.length;

		return {
			ready: true,
			total,
			importCv,
			reviewCv,
			rewriteSection,
			coverLetter,
			matchJob,
			matchRomeFiche,
			uniqueUsers,
			totalAllTime,
			totalDelta: prevTotal === null ? null : total - prevTotal,
			importCvDelta: prevImportCv === null ? null : importCv - prevImportCv,
			reviewCvDelta: prevReviewCv === null ? null : reviewCv - prevReviewCv,
			rewriteSectionDelta: prevRewriteSection === null ? null : rewriteSection - prevRewriteSection,
			coverLetterDelta: prevCoverLetter === null ? null : coverLetter - prevCoverLetter,
			matchJobDelta: prevMatchJob === null ? null : matchJob - prevMatchJob,
			matchRomeFicheDelta: prevMatchRomeFiche === null ? null : matchRomeFiche - prevMatchRomeFiche,
			uniqueUsersDelta: prevUniqueUsers === null ? null : uniqueUsers - prevUniqueUsers,
		};
	}

	async getApiErrorStats(
		period: AdminDashboardPeriod,
		now = new Date(),
	): Promise<AdminApiErrorStats> {
		const since = periodStart(period, now);
		const previous = previousPeriodWindow(period, now);
		const whereBase = since ? { createdAt: { gte: since } } : {};
		const prevWhere = previous ? { createdAt: { gte: previous.start, lt: previous.end } } : null;

		const [
			total,
			internalServerError,
			tooManyRequests,
			timeout,
			totalAllTime,
			uniqueGroups,
			prevTotal,
			prevInternalServerError,
			prevTooManyRequests,
			prevTimeout,
			prevUniqueGroups,
		] = await Promise.all([
			prisma.apiErrorEvent.count({ where: whereBase }),
			prisma.apiErrorEvent.count({
				where: { ...whereBase, code: "INTERNAL_SERVER_ERROR" },
			}),
			prisma.apiErrorEvent.count({
				where: { ...whereBase, code: "TOO_MANY_REQUESTS" },
			}),
			prisma.apiErrorEvent.count({
				where: { ...whereBase, code: "TIMEOUT" },
			}),
			prisma.apiErrorEvent.count(),
			prisma.apiErrorEvent.groupBy({
				by: ["userId"],
				where: {
					...whereBase,
					userId: { not: null },
				},
			}),
			prevWhere ? prisma.apiErrorEvent.count({ where: prevWhere }) : Promise.resolve(null),
			prevWhere
				? prisma.apiErrorEvent.count({
						where: {
							...prevWhere,
							code: "INTERNAL_SERVER_ERROR",
						},
					})
				: Promise.resolve(null),
			prevWhere
				? prisma.apiErrorEvent.count({
						where: {
							...prevWhere,
							code: "TOO_MANY_REQUESTS",
						},
					})
				: Promise.resolve(null),
			prevWhere
				? prisma.apiErrorEvent.count({
						where: { ...prevWhere, code: "TIMEOUT" },
					})
				: Promise.resolve(null),
			prevWhere
				? prisma.apiErrorEvent.groupBy({
						by: ["userId"],
						where: {
							...prevWhere,
							userId: { not: null },
						},
					})
				: Promise.resolve(null),
		]);

		const uniqueUsers = uniqueGroups.length;
		const prevUniqueUsers = prevUniqueGroups === null ? null : prevUniqueGroups.length;

		return {
			ready: true,
			total,
			internalServerError,
			tooManyRequests,
			timeout,
			uniqueUsers,
			totalAllTime,
			totalDelta: prevTotal === null ? null : total - prevTotal,
			internalServerErrorDelta:
				prevInternalServerError === null ? null : internalServerError - prevInternalServerError,
			tooManyRequestsDelta:
				prevTooManyRequests === null ? null : tooManyRequests - prevTooManyRequests,
			timeoutDelta: prevTimeout === null ? null : timeout - prevTimeout,
			uniqueUsersDelta: prevUniqueUsers === null ? null : uniqueUsers - prevUniqueUsers,
		};
	}

	/**
	 * Funnel produit par cohorte : inscrits de la période → profil → CV → téléchargement → achat.
	 * Chaque étape compte les utilisateurs distincts de la cohorte (pas les événements).
	 * Les visites avant inscription ne sont pas mesurées (aucune donnée en base).
	 */
	async getFunnelStats(period: AdminDashboardPeriod, now = new Date()): Promise<AdminFunnelStats> {
		const since = periodStart(period, now);
		const previous = previousPeriodWindow(period, now);
		const cohort = since ? { createdAt: { gte: since } } : {};

		const [signup, profile, cv, download, purchase, ai, prevSignup] = await Promise.all([
			prisma.user.count({ where: cohort }),
			prisma.user.count({ where: { ...cohort, profile: { isNot: null } } }),
			prisma.user.count({ where: { ...cohort, cvs: { some: {} } } }),
			prisma.user.count({ where: { ...cohort, downloadEvents: { some: {} } } }),
			prisma.user.count({
				where: { ...cohort, orders: { some: { status: { in: [...PAID_ORDER_STATUSES] } } } },
			}),
			prisma.user.count({ where: { ...cohort, aiEvents: { some: {} } } }),
			previous
				? prisma.user.count({ where: { createdAt: { gte: previous.start, lt: previous.end } } })
				: Promise.resolve(null),
		]);

		const counts: Array<[AdminFunnelStepKey, number]> = [
			["signup", signup],
			["profile", profile],
			["cv", cv],
			["download", download],
			["purchase", purchase],
		];
		const steps = counts.map(([key, count], index): AdminFunnelStep => {
			const prevCount = index === 0 ? null : (counts[index - 1]?.[1] ?? null);
			return {
				key,
				count,
				rateFromSignup: percent(count, signup),
				rateFromPrevious: prevCount === null ? null : percent(count, prevCount),
			};
		});

		return {
			ready: true,
			steps,
			ai: { count: ai, rateFromSignup: percent(ai, signup) },
			signupsDelta: prevSignup === null ? null : signup - prevSignup,
		};
	}

	/**
	 * Inscrits, téléchargements et achats de la cohorte, par source d'acquisition.
	 * Les comptes antérieurs à la mesure ou sans source tombent dans « inconnu » (`source: null`).
	 * Au-delà de `ACQUISITION_TOP_SOURCES` sources, le reste est regroupé dans une ligne `autres`.
	 */
	async getAcquisitionStats(
		period: AdminDashboardPeriod,
		now = new Date(),
	): Promise<AdminAcquisitionStats> {
		const since = periodStart(period, now);
		const cohort = since ? { createdAt: { gte: since } } : {};

		const [signups, downloads, purchases] = await Promise.all([
			prisma.user.groupBy({ by: ["acquisitionSource"], where: cohort, _count: { _all: true } }),
			prisma.user.groupBy({
				by: ["acquisitionSource"],
				where: { ...cohort, downloadEvents: { some: {} } },
				_count: { _all: true },
			}),
			prisma.user.groupBy({
				by: ["acquisitionSource"],
				where: { ...cohort, orders: { some: { status: { in: [...PAID_ORDER_STATUSES] } } } },
				_count: { _all: true },
			}),
		]);

		const countBySource = (
			groups: Array<{ acquisitionSource: string | null; _count: { _all: number } }>,
		) => new Map(groups.map((g) => [g.acquisitionSource, g._count._all]));
		const downloadsBySource = countBySource(downloads);
		const purchasesBySource = countBySource(purchases);

		const rows = signups
			.map(
				(g): AdminAcquisitionRow => ({
					source: g.acquisitionSource,
					signups: g._count._all,
					downloads: downloadsBySource.get(g.acquisitionSource) ?? 0,
					purchases: purchasesBySource.get(g.acquisitionSource) ?? 0,
				}),
			)
			// Inconnu en dernier ; sinon par inscrits décroissants, puis nom (ordre stable)
			.sort((a, b) => {
				if ((a.source === null) !== (b.source === null)) return a.source === null ? 1 : -1;
				return b.signups - a.signups || (a.source ?? "").localeCompare(b.source ?? "");
			});

		const known = rows.filter((r) => r.source !== null);
		const unknown = rows.filter((r) => r.source === null);
		const top = known.slice(0, ACQUISITION_TOP_SOURCES);
		const rest = known.slice(ACQUISITION_TOP_SOURCES);
		if (rest.length > 0) {
			top.push({
				source: "autres",
				signups: rest.reduce((n, r) => n + r.signups, 0),
				downloads: rest.reduce((n, r) => n + r.downloads, 0),
				purchases: rest.reduce((n, r) => n + r.purchases, 0),
			});
		}

		return { ready: true, rows: [...top, ...unknown] };
	}

	/** CA des commandes payées dans la période. PENDING et EXPIRED sont exclus. */
	async getSalesStats(period: AdminDashboardPeriod, now = new Date()): Promise<AdminSalesStats> {
		const since = periodStart(period, now);
		const previous = previousPeriodWindow(period, now);
		const [current, prev] = await Promise.all([
			aggregatePaidOrders(since ? { gte: since } : undefined),
			previous
				? aggregatePaidOrders({ gte: previous.start, lt: previous.end })
				: Promise.resolve(null),
		]);
		return {
			ready: true,
			revenueCents: current.revenueCents,
			ordersCount: current.ordersCount,
			refundedCents: current.refundedCents,
			revenueCentsDelta: prev === null ? null : current.revenueCents - prev.revenueCents,
			ordersCountDelta: prev === null ? null : current.ordersCount - prev.ordersCount,
			refundedCentsDelta: prev === null ? null : current.refundedCents - prev.refundedCents,
		};
	}
}

export const adminDashboardService = new AdminDashboardService();
