import { prisma } from "../../../lib/prisma";
import { cvService } from "../cv/cvService";
import { NotFoundError } from "../errors";
import { profileService } from "../profile/profileService";

/** Version du format d'export (à incrémenter si la structure change). */
export const USER_DATA_EXPORT_VERSION = 1;

/**
 * Export RGPD (portabilité) : toutes les données personnelles de l'utilisateur, en JSON.
 * Exclus volontairement : mot de passe, tokens de session / OAuth, identifiants Stripe.
 * Ownership : tout est filtré par `userId` (jamais fourni par le client).
 */
export async function exportUserData(userId: string) {
	const user = await prisma.user.findUnique({
		where: { id: userId },
		select: {
			email: true,
			name: true,
			image: true,
			createdAt: true,
			lastLoginAt: true,
			plan: true,
			subscriptionEnd: true,
			downloadCredits: true,
			freeDownloadsRemaining: true,
			maxCvs: true,
			extraStorageSlots: true,
			iaRequestsUsed: true,
		},
	});
	if (!user) {
		throw new NotFoundError("USER", userId);
	}

	const [
		profile,
		cvRows,
		unlocked,
		orders,
		creditSpends,
		downloadGrants,
		aiEvents,
		aiResults,
		downloads,
		withdrawalRequests,
	] = await Promise.all([
		profileService.findCompleteByUserId(userId),
		prisma.cV.findMany({
			where: { userId },
			select: { id: true },
			orderBy: { createdAt: "asc" },
		}),
		prisma.unlockedTemplate.findMany({
			where: { userId },
			select: { unlockedAt: true, method: true, template: { select: { name: true } } },
		}),
		prisma.order.findMany({
			where: { userId },
			orderBy: { createdAt: "asc" },
			select: {
				kind: true,
				status: true,
				productLabel: true,
				amountCents: true,
				currency: true,
				downloadCredits: true,
				freeDownloads: true,
				cvSlots: true,
				termsVersion: true,
				termsAcceptedAt: true,
				refundedAmountCents: true,
				refundedAt: true,
				paidAt: true,
				createdAt: true,
			},
		}),
		prisma.creditSpend.findMany({
			where: { userId },
			orderBy: { createdAt: "asc" },
			select: { kind: true, method: true, creditsSpent: true, label: true, createdAt: true },
		}),
		prisma.downloadGrant.findMany({
			where: { userId },
			select: { reason: true, amount: true, createdAt: true },
		}),
		prisma.aiEvent.findMany({
			where: { userId },
			orderBy: { createdAt: "asc" },
			select: { feature: true, detail: true, creditsSpent: true, createdAt: true },
		}),
		prisma.aiResult.findMany({
			where: { userId },
			orderBy: { createdAt: "asc" },
			select: {
				feature: true,
				title: true,
				cvId: true,
				payload: true,
				appliedAt: true,
				createdAt: true,
			},
		}),
		prisma.downloadEvent.findMany({
			where: { userId },
			orderBy: { createdAt: "asc" },
			select: { variant: true, cvId: true, createdAt: true },
		}),
		prisma.withdrawalRequest.findMany({
			where: { userId },
			orderBy: { createdAt: "asc" },
			select: {
				firstName: true,
				lastName: true,
				email: true,
				productLabel: true,
				purchaseDate: true,
				purchaseReference: true,
				status: true,
				processedAt: true,
				receiptSentAt: true,
				createdAt: true,
			},
		}),
	]);

	const cvsRaw = await Promise.all(cvRows.map((row) => cvService.findById(row.id)));
	const templates = await prisma.cVTemplate.findMany({
		where: { id: { in: [...new Set(cvsRaw.map((cv) => cv.templateId))] } },
		select: { id: true, name: true },
	});
	const templateNames = new Map(templates.map((t) => [t.id, t.name]));
	const cvs = cvsRaw.map((cv) => ({
		...cv,
		templateName: templateNames.get(cv.templateId) ?? null,
	}));

	return {
		exportVersion: USER_DATA_EXPORT_VERSION,
		exportedAt: new Date().toISOString(),
		account: user,
		profile,
		cvs,
		unlockedTemplates: unlocked.map((u) => ({
			template: u.template.name,
			unlockedAt: u.unlockedAt,
			method: u.method,
		})),
		orders,
		creditSpends,
		downloadGrants,
		aiEvents,
		aiResults,
		downloads,
		withdrawalRequests,
	};
}
