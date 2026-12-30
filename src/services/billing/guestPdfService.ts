import { randomBytes } from "node:crypto";
import { Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import type { SalesConsent } from "../../utils/salesTerms";
import {
	GUEST_PDF_RETENTION_DAYS,
	GUEST_PHOTO_MAX_CHARS,
	GUEST_SNAPSHOT_MAX_BYTES,
	requireGuestPdfOffer,
	resolveGuestPdfOffer,
} from "../commons/guestPdf";
import { RateLimiter } from "../commons/rateLimit";
import { templateAccessService } from "../commons/templateAccessService";
import { extractPrimaryColorName } from "../cv/extractPrimaryColorName";
import { NotFoundError, ValidationError } from "../errors";
import { sendGuestPdfEmail } from "../mail/mailService";
import { getPdfProvider } from "../pdf/getPdfProvider";
import {
	buildPdfPrintUrl,
	createPdfPrintToken,
	resolvePdfPrintBaseUrl,
} from "../pdf/pdfPrintToken";
import { PDF_DEFAULT_TIMEOUT_MS, type PdfProvider } from "../pdf/pdfProvider";
import { PDF_FAILED_MESSAGE, recordPdfFailure } from "../pdf/recordPdfFailure";
import { cvSaveSchema } from "../schemas/cvSave.schema";
import { getPreviewStorage, type PreviewStorage } from "../storage/previewStorage";
import { requireSalesConsent } from "./salesConsent";
import type { StripeBillingClient } from "./stripeCheckoutService";
import { getStripe } from "./stripeClient";

export type GuestPdfOfferView = {
	priceCents: number;
	available: boolean;
};

export type GuestPdfStatusValue =
	"AWAITING_PAYMENT" | "PENDING" | "RUNNING" | "READY" | "FAILED" | "EXPIRED" | "REFUNDED";

export type GuestPdfStatusResult = {
	status: GuestPdfStatusValue;
	pdfUrl: string | null;
	errorMessage: string | null;
};

export type FulfillGuestPdfInput = {
	stripeSessionId: string;
	guestToken: string;
	paidPriceId: string;
	amountCents?: number | null | undefined;
	paymentIntentId?: string | null | undefined;
	currency?: string | null | undefined;
	email?: string | null | undefined;
};

/** 5 ouvertures de Checkout invité par IP et par heure. */
const checkoutLimiter = new RateLimiter(
	5,
	60 * 60 * 1000,
	"Trop de demandes de paiement. Réessayez dans une heure.",
);

function appBaseUrl(): string {
	const raw = process.env.NEXTAUTH_URL?.trim() || "http://localhost:3001";
	return raw.replace(/\/$/, "");
}

function isTestEnv(): boolean {
	return process.env.VITEST === "true" || process.env.NODE_ENV === "test";
}

const SETTLED = ["PAID", "REFUNDED", "PARTIALLY_REFUNDED"] as const;

export class GuestPdfService {
	constructor(
		private readonly stripeFactory: () => StripeBillingClient = getStripe,
		private readonly providerFactory: () => PdfProvider = getPdfProvider,
		private readonly limiter: RateLimiter = checkoutLimiter,
		private readonly storageFactory: () => PreviewStorage = getPreviewStorage,
	) {}

	/** Prix affiché à l'invité pour un template (achat ouvert si un Price Stripe existe). */
	async getOffer(templateId: string): Promise<GuestPdfOfferView> {
		const template = await prisma.cVTemplate.findUnique({
			where: { id: templateId },
			select: { isActive: true, isPremium: true, priceCents: true, stripePriceId: true },
		});
		if (!template?.isActive) {
			throw new NotFoundError("CV_TEMPLATE", templateId);
		}
		const offer = await resolveGuestPdfOffer(template);
		return { priceCents: offer.priceCents, available: offer.stripePriceId !== null };
	}

	/**
	 * Valide le CV de l'invité, le fige (snapshot) et ouvre un Checkout hébergé.
	 * Aucune génération avant paiement confirmé.
	 */
	async createCheckout(
		cv: unknown,
		clientKey: string,
		consent: SalesConsent,
	): Promise<{ url: string; downloadToken: string }> {
		this.limiter.check(clientKey || "unknown");
		const acceptedTerms = requireSalesConsent(consent);

		const parsed = cvSaveSchema.safeParse(cv);
		if (!parsed.success) {
			throw new ValidationError("Le CV envoyé est invalide");
		}
		const { cvId: _cvId, ...snapshot } = parsed.data;
		if ((snapshot.photo?.length ?? 0) > GUEST_PHOTO_MAX_CHARS) {
			throw new ValidationError("La photo est trop volumineuse");
		}
		if (Buffer.byteLength(JSON.stringify(snapshot), "utf8") > GUEST_SNAPSHOT_MAX_BYTES) {
			throw new ValidationError("Le CV est trop volumineux");
		}

		const template = await prisma.cVTemplate.findUnique({
			where: { id: snapshot.templateId },
			select: {
				id: true,
				name: true,
				isActive: true,
				isPremium: true,
				priceCents: true,
				stripePriceId: true,
			},
		});
		if (!template?.isActive) {
			throw new ValidationError("Ce modèle n'est pas disponible");
		}
		await templateAccessService.assertLayoutAllowed(template.id, snapshot.layoutGeneral);

		const offer = requireGuestPdfOffer(await resolveGuestPdfOffer(template));

		const downloadToken = randomBytes(24).toString("base64url");
		const base = appBaseUrl();
		const stripe = this.stripeFactory();
		const session = await stripe.checkout.sessions.create({
			mode: "payment",
			line_items: [{ price: offer.stripePriceId, quantity: 1 }],
			metadata: { guestToken: downloadToken },
			success_url: `${base}/telecharger/${downloadToken}`,
			cancel_url: `${base}/cv/0?checkout=cancel`,
		});
		if (!session.id || !session.url) {
			throw new ValidationError("Impossible d'ouvrir le paiement");
		}

		const expiresAt = new Date(Date.now() + GUEST_PDF_RETENTION_DAYS * 24 * 60 * 60 * 1000);
		await prisma.order.create({
			data: {
				userId: null,
				status: "PENDING",
				kind: "GUEST_PDF",
				templateId: template.id,
				productLabel: `Impression CV — ${template.name}`,
				amountCents: offer.priceCents,
				currency: "eur",
				stripeSessionId: session.id,
				stripePriceId: offer.stripePriceId,
				...acceptedTerms,
				guestPurchase: {
					create: {
						templateId: template.id,
						snapshot: snapshot as object,
						primaryColorName: extractPrimaryColorName(snapshot.layoutGeneral),
						downloadToken,
						expiresAt,
					},
				},
			},
		});

		return { url: session.url, downloadToken };
	}

	/**
	 * Passe la commande en payée (idempotent par session) et lance la génération.
	 * Le prix payé doit être celui figé à l'ouverture du Checkout.
	 */
	async fulfillPaidSession(input: FulfillGuestPdfInput): Promise<{ alreadyFulfilled: boolean }> {
		const sessionId = input.stripeSessionId.trim();
		if (!sessionId) throw new ValidationError("Session Stripe manquante");

		const order = await prisma.order.findUnique({
			where: { stripeSessionId: sessionId },
			include: { guestPurchase: { select: { id: true, downloadToken: true } } },
		});
		if (!order || order.kind !== "GUEST_PDF" || !order.guestPurchase) {
			throw new NotFoundError("Commande", sessionId);
		}
		if (order.guestPurchase.downloadToken !== input.guestToken) {
			throw new ValidationError("L'achat ne correspond pas à la commande");
		}
		if (order.stripePriceId !== input.paidPriceId) {
			throw new ValidationError("Le prix payé ne correspond pas à l'impression");
		}
		if ((SETTLED as readonly string[]).includes(order.status)) {
			return { alreadyFulfilled: true };
		}

		const amountCents =
			input.amountCents != null && input.amountCents >= 0 ? input.amountCents : order.amountCents;
		const paymentIntentId = input.paymentIntentId?.trim() || null;
		const email = input.email?.trim() || null;
		const updated = await prisma.order.updateMany({
			where: { id: order.id, status: { in: ["PENDING", "EXPIRED"] } },
			data: {
				status: "PAID",
				amountCents,
				currency: input.currency?.trim() || "eur",
				paidAt: new Date(),
				customerEmail: email,
				...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
			},
		});
		if (updated.count === 0) return { alreadyFulfilled: true };

		// En Vitest, les tests appellent processPurchase explicitement (évite la course).
		if (!isTestEnv()) {
			void this.processPurchase(order.guestPurchase.id).catch((err) => {
				console.error("[guestPdfService.processPurchase]", order.guestPurchase?.id, err);
			});
		}
		return { alreadyFulfilled: false };
	}

	/**
	 * Claim atomique PENDING→RUNNING (commande payée seulement), génère, stocke,
	 * purge le snapshot et envoie le lien par email.
	 */
	async processPurchase(purchaseId: string): Promise<void> {
		const claimed = await prisma.guestPdfPurchase.updateMany({
			where: { id: purchaseId, status: "PENDING", order: { status: "PAID" } },
			data: { status: "RUNNING", startedAt: new Date() },
		});
		if (claimed.count === 0) return;

		const purchase = await prisma.guestPdfPurchase.findUnique({
			where: { id: purchaseId },
			include: { order: { select: { customerEmail: true } } },
		});
		if (!purchase) return;

		try {
			if (!purchase.snapshot) {
				throw new NotFoundError("Snapshot du CV", purchaseId);
			}
			const title = (purchase.snapshot as { title?: string }).title?.trim() || "CV";

			const token = createPdfPrintToken({
				cvId: purchase.id,
				userId: "guest",
				logo: 0,
				signature: "minimal",
				guest: true,
			});
			const renderUrl = buildPdfPrintUrl({
				baseUrl: resolvePdfPrintBaseUrl(),
				cvId: purchase.id,
				token,
			});
			const buffer = await this.providerFactory().generate({
				renderUrl,
				timeoutMs: PDF_DEFAULT_TIMEOUT_MS,
				title,
			});
			const { publicUrl } = await this.storageFactory().put({
				key: `guest/${purchase.downloadToken}.pdf`,
				body: buffer,
				contentType: "application/pdf",
			});

			// Minimisation RGPD : le CV n'est plus nécessaire une fois le PDF produit.
			await prisma.guestPdfPurchase.update({
				where: { id: purchase.id },
				data: {
					status: "READY",
					pdfUrl: publicUrl,
					snapshot: Prisma.DbNull,
					finishedAt: new Date(),
					errorMessage: null,
				},
			});

			const email = purchase.order.customerEmail;
			if (email) {
				try {
					await sendGuestPdfEmail(email, `${appBaseUrl()}/telecharger/${purchase.downloadToken}`);
				} catch (err) {
					// Le lien reste affiché sur la page de retour : l'email n'est qu'un secours.
					console.error("[guestPdfService.email]", purchase.id, err);
				}
			}
		} catch (err) {
			await recordPdfFailure({
				path: "guest.generate",
				context: `Achat invité ${purchase.id}`,
				error: err,
			});
			await prisma.guestPdfPurchase.update({
				where: { id: purchase.id },
				data: { status: "FAILED", errorMessage: PDF_FAILED_MESSAGE, finishedAt: new Date() },
			});
		}
	}

	/** Statut par jeton secret. Relance la génération d'un achat payé resté PENDING. */
	async getStatus(downloadToken: string): Promise<GuestPdfStatusResult> {
		const purchase = await this.requireByToken(downloadToken);
		const orderStatus = purchase.order.status;

		if (orderStatus === "REFUNDED") {
			return { status: "REFUNDED", pdfUrl: null, errorMessage: null };
		}
		if (purchase.expiresAt.getTime() < Date.now()) {
			return { status: "EXPIRED", pdfUrl: null, errorMessage: null };
		}
		if (orderStatus === "PENDING" || orderStatus === "EXPIRED") {
			return { status: "AWAITING_PAYMENT", pdfUrl: null, errorMessage: null };
		}

		if (purchase.status === "PENDING" && !isTestEnv()) {
			void this.processPurchase(purchase.id).catch((err) => {
				console.error("[guestPdfService.processPurchase.requeue]", purchase.id, err);
			});
		}
		return {
			status: purchase.status,
			pdfUrl: purchase.status === "READY" ? purchase.pdfUrl : null,
			errorMessage: purchase.errorMessage,
		};
	}

	/** Relance après échec : possible tant que le snapshot existe et que la commande est payée. */
	async retry(downloadToken: string): Promise<void> {
		const purchase = await this.requireByToken(downloadToken);
		if (purchase.order.status !== "PAID" && purchase.order.status !== "PARTIALLY_REFUNDED") {
			throw new ValidationError("Cette commande n'est pas payée");
		}
		if (purchase.expiresAt.getTime() < Date.now()) {
			throw new ValidationError("Ce lien a expiré");
		}
		if (!purchase.snapshot) {
			throw new ValidationError("Impossible de relancer cette génération");
		}
		const reset = await prisma.guestPdfPurchase.updateMany({
			where: { id: purchase.id, status: "FAILED" },
			data: { status: "PENDING", errorMessage: null, finishedAt: null },
		});
		if (reset.count === 0) {
			throw new ValidationError("Impossible de relancer cette génération");
		}
		if (!isTestEnv()) {
			void this.processPurchase(purchase.id).catch((err) => {
				console.error("[guestPdfService.processPurchase.retry]", purchase.id, err);
			});
		}
	}

	/** Remboursement intégral : le lien ne donne plus rien, le fichier et le snapshot sont supprimés. */
	async revokeOnRefund(orderId: string): Promise<void> {
		const purchase = await prisma.guestPdfPurchase.findUnique({ where: { orderId } });
		if (!purchase) return;
		await prisma.guestPdfPurchase.update({
			where: { id: purchase.id },
			data: { snapshot: Prisma.DbNull, pdfUrl: null },
		});
		await this.storageFactory().deleteIfManaged(purchase.pdfUrl);
	}

	/** Données du rendu print : snapshot d'un achat payé, jamais avant paiement. */
	async getPrintSnapshot(purchaseId: string): Promise<unknown> {
		const purchase = await prisma.guestPdfPurchase.findUnique({
			where: { id: purchaseId },
			select: { snapshot: true, order: { select: { status: true } } },
		});
		if (!purchase?.snapshot || purchase.order.status !== "PAID") {
			throw new NotFoundError("Achat invité", purchaseId);
		}
		return purchase.snapshot;
	}

	private async requireByToken(downloadToken: string) {
		const token = downloadToken.trim();
		const purchase = token
			? await prisma.guestPdfPurchase.findUnique({
					where: { downloadToken: token },
					include: { order: { select: { status: true, customerEmail: true } } },
				})
			: null;
		if (!purchase) throw new NotFoundError("Achat invité", "token");
		return purchase;
	}
}

export const guestPdfService = new GuestPdfService();
