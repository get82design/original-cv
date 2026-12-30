import { createHash, randomBytes } from "node:crypto";
import { hash } from "bcrypt";
import type { User } from "../../../generated/prisma/client";
import { PlanRole } from "../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import { getStripe } from "../billing/stripeClient";
import { clampGrant } from "../commons/creditCap";
import { cvLimit } from "../commons/cvSlots";
import { templateAccessService } from "../commons/templateAccessService";
import { ConflictError, NotFoundError, ValidationError } from "../errors";
import { sendPasswordResetEmail } from "../mail/mailService";
import type { UpdateUserInput } from "../schemas/user.schema";
import { getPreviewStorage } from "../storage/previewStorage";
import {
	ACQUISITION_WINDOW_MS,
	type AcquisitionInput,
	normalizeAcquisition,
} from "./acquisitionSource";
import {
	ACCOUNT_GRACE_DAYS,
	accountPurgeDate,
	DAY_MS,
	DELETE_ACCOUNT_CONFIRMATION,
} from "./deleteAccount.constants";
import { assertCvDailyDownloadLimit, getCvDownloadGuardStatus } from "./downloadGuards";
import { exportUserData } from "./exportUserData";

/** Raisons de cadeau free download — one-shot par user */
export const FREE_DOWNLOAD_GRANT_REASONS = [
	"PROFILE_CREATED",
	"TEMPLATE_PURCHASED",
	"FIRST_CV_SAVED",
] as const;

export type FreeDownloadGrantReason = (typeof FREE_DOWNLOAD_GRANT_REASONS)[number];

export { DELETE_ACCOUNT_CONFIRMATION } from "./deleteAccount.constants";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export class UserService {
	async findAll() {
		return prisma.user.findMany();
	}

	async findById(id: string) {
		const user = await prisma.user.findUnique({
			where: {
				id,
			},
		});
		if (!user) {
			throw new NotFoundError("USER", id);
		}
		return user;
	}

	/**
	 * Compte désactivé par un admin. Recherche aussi par email : à la première connexion Google ou
	 * GitHub sur un compte existant, l'id reçu est encore celui du fournisseur.
	 */
	async isAccountDisabled(user: { id?: string | null; email?: string | null }): Promise<boolean> {
		const or = [
			...(user.id ? [{ id: user.id }] : []),
			...(user.email ? [{ email: user.email }] : []),
		];
		if (or.length === 0) return false;
		const disabled = await prisma.user.findFirst({
			where: { isActive: false, OR: or },
			select: { id: true },
		});
		return disabled !== null;
	}

	/** Emails enregistrés en minuscules : la recherche ne dépend pas de la casse saisie. */
	async findByEmail(email: string): Promise<User | null> {
		return prisma.user.findUnique({
			where: { email: normalizeEmail(email) },
		});
	}

	/**
	 * Avant une connexion Google ou GitHub : `allowed: false` si elle doit être refusée, faute d'email
	 * vérifié par le fournisseur. Un compte fournisseur déjà rattaché passe toujours.
	 *
	 * L'inscription par mot de passe ne vérifie pas l'email : le compte trouvé a pu être créé par un
	 * tiers. La première preuve de propriété retire donc ses anciens accès : mot de passe, comptes
	 * rattachés et sessions ouvertes (`emailVerified` change, voir le callback `jwt`).
	 */
	async prepareOAuthSignIn(input: {
		provider: string;
		providerAccountId: string;
		verifiedEmail: string | null;
	}): Promise<{ allowed: boolean; passwordRemoved: boolean }> {
		const { provider, providerAccountId, verifiedEmail } = input;
		const linked = await prisma.account.findUnique({
			where: { provider_providerAccountId: { provider, providerAccountId } },
			select: { id: true },
		});
		if (linked) return { allowed: true, passwordRemoved: false };
		if (!verifiedEmail) return { allowed: false, passwordRemoved: false };
		return { allowed: true, passwordRemoved: await this.claimVerifiedEmail(verifiedEmail) };
	}

	/**
	 * Email prouvé pour la première fois. Sans effet s'il l'était déjà ou si le compte n'existe pas.
	 * Renvoie `true` si un mot de passe a été retiré.
	 */
	async claimVerifiedEmail(email: string): Promise<boolean> {
		const user = await this.findByEmail(email);
		if (!user || user.emailVerified) return false;
		return prisma.$transaction(async (tx) => {
			const { count } = await tx.user.updateMany({
				where: { id: user.id, emailVerified: null },
				data: { emailVerified: new Date(), password: null },
			});
			if (count === 0) return false;
			await tx.account.deleteMany({ where: { userId: user.id } });
			await tx.passwordResetToken.deleteMany({ where: { email: user.email } });
			return user.password !== null;
		});
	}

	async updateProfile(id: string, data: UpdateUserInput) {
		const user = await prisma.user.findUnique({
			where: {
				id,
			},
		});

		if (!user) {
			throw new NotFoundError("USER", id);
		}

		return prisma.user.update({
			where: { id },
			data: {
				...(data.name !== undefined ? { name: data.name } : {}),
				...(data.image !== undefined ? { image: data.image } : {}),
				...(data.hideCvOnboarding !== undefined ? { hideCvOnboarding: data.hideCvOnboarding } : {}),
			},
		});
	}

	async consumeDownloadCredit(id: string) {
		return this.consumePaidDownload(id);
	}

	/** Export gratuit (avec logo) possible ? */
	async canDownloadFree(id: string) {
		const user = await this.findById(id);
		return user.freeDownloadsRemaining > 0;
	}

	/** Export payant (sans logo) possible ? */
	async canDownloadPaid(id: string) {
		const user = await this.findById(id);
		return user.downloadCredits > 0;
	}

	/** Statut pour la modal de téléchargement (+ garde-fous si cvId fourni) */
	async getDownloadStatus(id: string, options?: { cvId?: string | undefined }) {
		const user = await this.findById(id);
		const base = {
			freeDownloadsRemaining: user.freeDownloadsRemaining,
			downloadCredits: user.downloadCredits,
			canDownloadFree: user.freeDownloadsRemaining > 0,
			canDownloadPaid: user.downloadCredits > 0,
		};

		const cvId = options?.cvId?.trim();
		if (!cvId) {
			return {
				...base,
				lastDownloadAt: null as Date | null,
				recentDownloadWarn: false,
				downloadsLast24h: 0,
				dailyLimitReached: false,
			};
		}

		const guards = await getCvDownloadGuardStatus(id, cvId);
		return { ...base, ...guards };
	}

	/** Consomme 1 téléchargement gratuit (avec logo) + log stats */
	async consumeFreeDownload(
		id: string,
		meta?: {
			cvId?: string | undefined;
			templateId?: string | undefined;
			primaryColorName?: string | undefined;
		},
	) {
		const user = await this.findById(id);
		if (user.freeDownloadsRemaining <= 0) {
			throw new ValidationError("No free downloads available");
		}

		await this.assertPremiumDownloadAllowed(id, meta);
		if (meta?.cvId) {
			await assertCvDailyDownloadLimit(id, meta.cvId);
		}

		const color = meta?.primaryColorName?.trim() || null;

		const [updated] = await prisma.$transaction([
			prisma.user.update({
				where: { id },
				data: { freeDownloadsRemaining: { decrement: 1 } },
			}),
			prisma.downloadEvent.create({
				data: {
					variant: "WITH_LOGO",
					hadAccount: true,
					userId: id,
					...(meta?.cvId ? { cvId: meta.cvId } : {}),
					...(meta?.templateId ? { templateId: meta.templateId } : {}),
					...(color ? { primaryColorName: color } : {}),
				},
			}),
		]);
		return updated;
	}

	/** Consomme 1 crédit payant (sans logo) + log stats */
	async consumePaidDownload(
		id: string,
		meta?: {
			cvId?: string | undefined;
			templateId?: string | undefined;
			primaryColorName?: string | undefined;
		},
	) {
		const user = await this.findById(id);
		if (user.downloadCredits <= 0) {
			throw new ValidationError("No download credits available");
		}

		await this.assertPremiumDownloadAllowed(id, meta);
		if (meta?.cvId) {
			await assertCvDailyDownloadLimit(id, meta.cvId);
		}

		const color = meta?.primaryColorName?.trim() || null;

		const [updated] = await prisma.$transaction([
			prisma.user.update({
				where: { id },
				data: { downloadCredits: { decrement: 1 } },
			}),
			prisma.downloadEvent.create({
				data: {
					variant: "WITHOUT_LOGO",
					hadAccount: true,
					userId: id,
					...(meta?.cvId ? { cvId: meta.cvId } : {}),
					...(meta?.templateId ? { templateId: meta.templateId } : {}),
					...(color ? { primaryColorName: color } : {}),
				},
			}),
		]);
		return updated;
	}

	/** Premium template : unlock requis avant export. */
	private async assertPremiumDownloadAllowed(
		userId: string,
		meta?: { cvId?: string | undefined; templateId?: string | undefined },
	) {
		let templateId = meta?.templateId;
		if (!templateId && meta?.cvId) {
			const cv = await prisma.cV.findUnique({
				where: { id: meta.cvId },
				select: { templateId: true },
			});
			templateId = cv?.templateId;
		}
		if (!templateId) return;
		await templateAccessService.assertCanDownloadTemplate(userId, templateId);
	}

	/**
	 * Accorde des téléchargements gratuits (one-shot par reason).
	 * Si la raison a déjà été accordée → ConflictError, pas de double cadeau.
	 */
	async grantFreeDownload(id: string, reason: FreeDownloadGrantReason, amount = 1) {
		if (amount < 1) {
			throw new ValidationError("Grant amount must be at least 1");
		}
		const current = await this.findById(id);

		// Cadeau tronqué au plafond de solde ; rien à accorder = raison non consommée.
		const granted = clampGrant(current.freeDownloadsRemaining, amount);
		if (granted < 1) return current;

		try {
			const [, user] = await prisma.$transaction([
				prisma.downloadGrant.create({
					data: { userId: id, reason, amount: granted },
				}),
				prisma.user.update({
					where: { id },
					data: { freeDownloadsRemaining: { increment: granted } },
				}),
			]);
			return user;
		} catch (err) {
			// unique (userId, reason) → déjà accordé
			if (
				err &&
				typeof err === "object" &&
				"code" in err &&
				(err as { code: string }).code === "P2002"
			) {
				throw new ConflictError(
					"DOWNLOAD_GRANT_ALREADY_USED",
					`Free download already granted for reason: ${reason}`,
				);
			}
			throw err;
		}
	}

	/**
	 * Cadeau d'étape (profil créé, premier CV) : appelé à chaque enregistrement, accordé une seule
	 * fois par compte. Un échec n'annule pas l'enregistrement déjà fait ; il sera retenté au prochain.
	 */
	async grantMilestoneGift(id: string, reason: "PROFILE_CREATED" | "FIRST_CV_SAVED") {
		try {
			const existing = await prisma.downloadGrant.findUnique({
				where: { userId_reason: { userId: id, reason } },
				select: { id: true },
			});
			if (!existing) await this.grantFreeDownload(id, reason);
		} catch (err) {
			// Deux enregistrements simultanés : le cadeau vient d'être accordé par l'autre
			if (err instanceof ConflictError) return;
			console.error(`[userService] cadeau ${reason} non accordé`, err);
		}
	}

	/** Ajoute des crédits payants (achat pack, etc.) */
	async grantPaidDownloadCredits(id: string, amount: number) {
		if (amount < 1) {
			throw new ValidationError("Credit amount must be at least 1");
		}
		await this.findById(id);
		return prisma.user.update({
			where: { id },
			data: { downloadCredits: { increment: amount } },
		});
	}

	async incrementIaRequests(id: string) {
		await this.findById(id);
		return prisma.user.update({
			where: { id },
			data: {
				iaRequestsUsed: {
					increment: 1,
				},
			},
		});
	}

	/** Compteur mensuel + log admin (feature + détail optionnel) */
	async logAiUsage(
		id: string,
		feature: "IMPORT_CV" | "REVIEW_CV" | "REWRITE_SECTION" | "COVER_LETTER",
		detail?: string,
	) {
		await this.findById(id);
		const trimmed = detail?.trim();
		const [updated] = await prisma.$transaction([
			prisma.user.update({
				where: { id },
				data: { iaRequestsUsed: { increment: 1 } },
			}),
			prisma.aiEvent.create({
				data: {
					userId: id,
					feature,
					...(trimmed ? { detail: trimmed.slice(0, 120) } : {}),
				},
			}),
		]);
		return updated;
	}

	async resetIaRequests(id: string) {
		await this.findById(id);
		return prisma.user.update({
			where: { id },
			data: { iaRequestsUsed: 0, lastIaReset: new Date() },
		});
	}

	async updateMaxCvs(id: string, maxCvs: number) {
		await this.findById(id);
		return prisma.user.update({
			where: { id },
			data: { maxCvs: maxCvs },
		});
	}

	async canCreateCv(id: string) {
		const user = await this.findById(id);

		const cvCount = await this.countUserCvs(id);

		return cvCount < cvLimit(user);
	}

	/** CV enregistrés / limite effective (base + emplacements achetés), pour l'affichage « 1/3 ». */
	async getCvQuota(id: string) {
		const user = await this.findById(id);
		const used = await this.countUserCvs(id);
		return { used, limit: cvLimit(user) };
	}

	async countUserCvs(id: string) {
		await this.findById(id);

		return prisma.cV.count({
			where: {
				userId: id,
			},
		});
	}

	async updatePlan(id: string, plan: PlanRole, subscriptionEnd?: Date) {
		const premiumPlans: PlanRole[] = [PlanRole.PREMIUM, PlanRole.PREMIUM_PLUS_IA];
		const user = await this.findById(id);
		if (premiumPlans.includes(plan) && !subscriptionEnd) {
			throw new ValidationError("Subscription end date is required for premium plan");
		}
		if (premiumPlans.includes(plan) && subscriptionEnd && subscriptionEnd < new Date()) {
			throw new ValidationError("Subscription end date must be in the future");
		}

		return prisma.user.update({
			where: {
				id,
			},
			data: {
				plan,
				subscriptionEnd: subscriptionEnd ?? user.subscriptionEnd,
			},
		});
	}

	async register(input: {
		email: string;
		password: string;
		name?: string;
		acquisition?: AcquisitionInput | undefined;
	}) {
		const existing = await this.findByEmail(input.email);
		if (existing) {
			throw new ConflictError(
				"USER_ALREADY_EXISTS",
				existing.deletedAt
					? `Ce compte est en cours de suppression. Connectez-vous dans les ${ACCOUNT_GRACE_DAYS} jours suivant la demande pour le réactiver.`
					: "Cet email est déjà utilisé",
			);
		}
		const hashedPassword = await hash(input.password, 12);
		const acquisition = normalizeAcquisition(input.acquisition);
		const user = await prisma.user.create({
			data: {
				email: normalizeEmail(input.email),
				password: hashedPassword,
				name: input.name ?? null,
				...(acquisition
					? {
							acquisitionSource: acquisition.source,
							acquisitionMedium: acquisition.medium,
							acquisitionCampaign: acquisition.campaign,
						}
					: {}),
			},
		});
		// Ne jamais renvoyer le password
		const { password: _, ...safeUser } = user;
		return safeUser;
	}

	/**
	 * Première source d'un compte créé en OAuth (Google / GitHub), connu seulement après la
	 * connexion. Posée une seule fois, et seulement pour un compte tout juste créé : un compte
	 * existant ne peut pas se voir attribuer une source en visitant une URL avec des UTM.
	 */
	async recordAcquisition(userId: string, input: AcquisitionInput) {
		const acquisition = normalizeAcquisition(input);
		if (!acquisition) return { recorded: false as const };
		const { count } = await prisma.user.updateMany({
			where: {
				id: userId,
				acquisitionSource: null,
				createdAt: { gte: new Date(Date.now() - ACQUISITION_WINDOW_MS) },
			},
			data: {
				acquisitionSource: acquisition.source,
				acquisitionMedium: acquisition.medium,
				acquisitionCampaign: acquisition.campaign,
			},
		});
		return { recorded: count > 0 };
	}

	async requestPasswordReset(email: string) {
		const user = await this.findByEmail(email);
		// Toujours le même retour (pas d'énumération d'emails)
		if (!user) {
			return { ok: true as const };
		}
		const rawToken = randomBytes(32).toString("hex");
		const tokenHash = createHash("sha256").update(rawToken).digest("hex");
		const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1h
		await prisma.passwordResetToken.deleteMany({
			where: { email: user.email },
		});
		await prisma.passwordResetToken.create({
			data: {
				email: user.email,
				tokenHash,
				expiresAt,
			},
		});
		const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3001";
		const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;
		await sendPasswordResetEmail(user.email, resetUrl);
		return { ok: true as const };
	}
	async resetPassword(input: { token: string; password: string }) {
		const tokenHash = createHash("sha256").update(input.token).digest("hex");
		const reset = await prisma.passwordResetToken.findUnique({
			where: { tokenHash },
		});
		if (!reset || reset.expiresAt < new Date()) {
			if (reset) {
				await prisma.passwordResetToken.delete({ where: { id: reset.id } });
			}
			throw new ValidationError("Lien de réinitialisation invalide ou expiré");
		}
		const user = await this.findByEmail(reset.email);
		if (!user) {
			await prisma.passwordResetToken.delete({ where: { id: reset.id } });
			throw new ValidationError("Lien de réinitialisation invalide ou expiré");
		}
		const hashedPassword = await hash(input.password, 12);
		await prisma.user.update({
			where: { id: user.id },
			data: { password: hashedPassword },
		});
		await prisma.passwordResetToken.deleteMany({
			where: { email: reset.email },
		});
		return { ok: true as const };
	}

	/** Export RGPD (portabilité) : profil, CV et historique, en JSON. */
	async exportData(userId: string) {
		return exportUserData(userId);
	}

	/**
	 * Demande de suppression du compte (soft-delete) : `deletedAt` posé, données conservées
	 * pendant `ACCOUNT_GRACE_DAYS` jours. Une reconnexion dans le délai réactive le compte,
	 * sinon `purgeExpiredAccounts` (CRON) le supprime définitivement.
	 * Idempotent : une 2e demande ne repousse pas l'échéance.
	 */
	async deleteAccount(userId: string, confirmation: string) {
		if (confirmation.trim() !== DELETE_ACCOUNT_CONFIRMATION) {
			throw new ValidationError("Pour confirmer, saisissez exactement « SUPPRIMER ».");
		}

		const user = await this.findById(userId);
		if (user.deletedAt) {
			return { ok: true as const, purgeAt: accountPurgeDate(user.deletedAt) };
		}

		const deletedAt = new Date();
		// Garde `deletedAt: null` : deux demandes simultanées ne créent qu'un seul événement.
		const claimed = await prisma.$transaction(async (tx) => {
			const { count } = await tx.user.updateMany({
				where: { id: userId, deletedAt: null },
				data: { deletedAt },
			});
			if (count > 0) {
				await tx.accountDeletionEvent.create({ data: { type: "REQUESTED" } });
			}
			return count > 0;
		});
		if (!claimed) {
			// Perdu la course : on renvoie l'échéance posée par l'autre demande.
			const current = await this.findById(userId);
			return { ok: true as const, purgeAt: accountPurgeDate(current.deletedAt ?? deletedAt) };
		}
		return { ok: true as const, purgeAt: accountPurgeDate(deletedAt) };
	}

	/**
	 * Annule une demande de suppression (grâce non expirée). No-op si le compte n'est pas en attente.
	 * Appelé aussi à la connexion (NextAuth `events.signIn`) : un compte actif ne génère aucun événement.
	 */
	async restoreAccount(userId: string) {
		await this.findById(userId);
		const restored = await prisma.$transaction(async (tx) => {
			const { count } = await tx.user.updateMany({
				where: { id: userId, deletedAt: { not: null } },
				data: { deletedAt: null },
			});
			if (count > 0) {
				await tx.accountDeletionEvent.create({ data: { type: "RESTORED" } });
			}
			return count > 0;
		});
		return { ok: true as const, restored };
	}

	/**
	 * Purge les comptes dont le délai de grâce est écoulé (appelé par le CRON).
	 * Un compte en échec (stockage indisponible…) n'empêche pas les suivants ; il sera retenté au prochain passage.
	 */
	async purgeExpiredAccounts(now: Date = new Date()) {
		const cutoff = new Date(now.getTime() - ACCOUNT_GRACE_DAYS * DAY_MS);
		const expired = await prisma.user.findMany({
			where: { deletedAt: { not: null, lte: cutoff } },
			select: { id: true },
		});

		let purged = 0;
		let failed = 0;
		for (const { id } of expired) {
			try {
				await this.purgeAccount(id);
				purged += 1;
			} catch (err) {
				failed += 1;
				console.error("[userService.purgeExpiredAccounts] échec", id, err);
			}
		}
		return { purged, failed };
	}

	/**
	 * Suppression définitive du compte (RGPD), après délai de grâce.
	 * Cascades Prisma : Profile, CV, grants, unlocks, sessions…
	 * Events (Download / AI / ApiError) : userId → null.
	 */
	async purgeAccount(userId: string) {
		const user = await this.findById(userId);

		// RGPD : tout le dossier utilisateur (aperçus, toutes les versions de PDF, anciens CV
		// déjà supprimés). Une erreur de stockage interrompt la suppression : on ne laisse pas
		// de fichiers orphelins, l'utilisateur peut réessayer.
		await getPreviewStorage().deleteByPrefix(`${userId}/`);

		// Le client Stripe porte email et nom ; les paiements restent chez Stripe (comptabilité).
		if (user.customerId) {
			try {
				await getStripe().customers.del(user.customerId);
			} catch (err) {
				console.error("[userService.deleteAccount] client Stripe non supprimé", err);
			}
		}

		await prisma.passwordResetToken.deleteMany({
			where: { email: user.email },
		});

		// Événement anonyme (aucun identifiant) pour les stats admin agrégées.
		// Rétractations : la demande reste (preuve, comme la commande). Close : coordonnées effacées ;
		// encore à traiter : gardées jusqu'à la clôture, sinon la personne ne pourrait être remboursée.
		await prisma.$transaction([
			prisma.withdrawalRequest.updateMany({
				where: { userId, status: { not: "PENDING" } },
				data: { firstName: null, lastName: null, email: null, purchaseReference: null },
			}),
			prisma.withdrawalRequest.updateMany({
				where: { userId, status: "PENDING" },
				data: { eraseContactOnClose: true },
			}),
			prisma.user.delete({ where: { id: userId } }),
			prisma.accountDeletionEvent.create({ data: { type: "PURGED" } }),
		]);
		return { ok: true as const };
	}
}

export const userService = new UserService();
