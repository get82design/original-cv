import type Stripe from "stripe";
import type { Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import type { SalesConsent } from "../../utils/salesTerms";
import { assertPackFitsCap, clampGifts } from "../commons/creditCap";
import { cvLimit, requireCvSlotOffer } from "../commons/cvSlots";
import { parseUnlockGifts } from "../commons/templateAccess";
import { unlockGrantReason } from "../commons/unlockedTemplateService";
import { ConflictError, NotFoundError, ValidationError } from "../errors";
import { guestPdfService } from "./guestPdfService";
import { type PromotionQuote, promotionService } from "./promotionService";
import { requireSalesConsent } from "./salesConsent";
import { getStripe } from "./stripeClient";

export type PurchasableCreditPack = {
	id: string;
	name: string;
	description: string | null;
	priceCents: number;
	downloadCredits: number;
	freeDownloads: number;
};

export type FulfillPaidPackInput = {
	stripeSessionId: string;
	userId: string;
	creditPackId: string;
	paidPriceId: string;
	customerId?: string | null | undefined;
	/** amount_total Stripe ; à défaut, le prix d'affichage du pack */
	amountCents?: number | null | undefined;
	paymentIntentId?: string | null | undefined;
	currency?: string | null | undefined;
};

export type FulfillPaidTemplateInput = {
	stripeSessionId: string;
	userId: string;
	templateId: string;
	paidPriceId: string;
	customerId?: string | null | undefined;
	/** amount_total Stripe ; à défaut, le prix catalogue du template */
	amountCents?: number | null | undefined;
	paymentIntentId?: string | null | undefined;
	currency?: string | null | undefined;
};

export type FulfillPaidCvSlotInput = {
	stripeSessionId: string;
	userId: string;
	paidPriceId: string;
	customerId?: string | null | undefined;
	/** amount_total Stripe ; à défaut, le prix d'affichage de l'emplacement */
	amountCents?: number | null | undefined;
	paymentIntentId?: string | null | undefined;
	currency?: string | null | undefined;
};

export type ChargeRefundInput = {
	paymentIntentId: string;
	amountRefundedCents: number;
	fullyRefunded: boolean;
};

/** Sous-ensemble Stripe utilisé par le checkout (injectable en test). */
export type StripeBillingClient = {
	customers: {
		create: (params: { email?: string; metadata?: Record<string, string> }) => Promise<{
			id: string;
		}>;
	};
	checkout: {
		sessions: {
			create: (
				params: Stripe.Checkout.SessionCreateParams,
			) => Promise<{ id: string; url: string | null }>;
			retrieve: (
				id: string,
				params?: Stripe.Checkout.SessionRetrieveParams,
			) => Promise<Stripe.Checkout.Session>;
		};
	};
	coupons: {
		create: (params: Stripe.CouponCreateParams) => Promise<{ id: string }>;
	};
	webhooks: {
		constructEvent: (payload: Buffer, header: string, secret: string) => Stripe.Event;
	};
};

/** Chemin relatif interne seulement (pas de //, pas de query) : évite une redirection ouverte. */
export const SAFE_RETURN_PATH = /^\/(?!\/)[\w\-/]{0,199}$/;

const CV_SLOT_PRODUCT_LABEL = "Emplacement CV";

const SETTLED_STATUSES = ["PAID", "REFUNDED", "PARTIALLY_REFUNDED"] as const;

function isUniqueConstraint(err: unknown): boolean {
	return (
		!!err && typeof err === "object" && "code" in err && (err as { code: string }).code === "P2002"
	);
}

function isSettledStatus(status: string): boolean {
	return (SETTLED_STATUSES as readonly string[]).includes(status);
}

function appBaseUrl(): string {
	const raw = process.env.NEXTAUTH_URL?.trim() || "http://localhost:3001";
	return raw.replace(/\/$/, "");
}

function priceIdFromSession(session: Stripe.Checkout.Session): string | null {
	const price = session.line_items?.data[0]?.price;
	if (!price) return null;
	return typeof price === "string" ? price : price.id;
}

function customerIdFromSession(session: Stripe.Checkout.Session): string | null {
	const customer = session.customer;
	if (!customer) return null;
	return typeof customer === "string" ? customer : customer.id;
}

function paymentIntentIdFromSession(session: Stripe.Checkout.Session): string | null {
	const paymentIntent = session.payment_intent;
	if (!paymentIntent) return null;
	return typeof paymentIntent === "string" ? paymentIntent : paymentIntent.id;
}

function paymentIntentIdFromCharge(charge: Stripe.Charge): string | null {
	const paymentIntent = charge.payment_intent;
	if (!paymentIntent) return null;
	return typeof paymentIntent === "string" ? paymentIntent : paymentIntent.id;
}

/** Champs de trace promo d'une commande : prix catalogue, remise et promo retenue. */
function promoOrderData(quote: PromotionQuote) {
	return {
		amountCents: quote.finalPriceCents,
		listAmountCents: quote.listPriceCents,
		discountCents: quote.discountCents,
		promotionId: quote.promotionId,
	};
}

export class StripeCheckoutService {
	constructor(private readonly stripeFactory: () => StripeBillingClient = getStripe) {}

	/** Packs actifs reliés à un Price Stripe (vitrine compte connecté). */
	async listPurchasablePacks(): Promise<PurchasableCreditPack[]> {
		const packs = await prisma.creditPack.findMany({
			where: { isActive: true, stripePriceId: { not: null } },
			orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
			select: {
				id: true,
				name: true,
				description: true,
				priceCents: true,
				downloadCredits: true,
				freeDownloads: true,
			},
		});
		return packs;
	}

	/** Ouvre un Checkout hébergé et enregistre la commande en attente. */
	async createCreditPackCheckout(
		userId: string,
		packId: string,
		consent: SalesConsent,
		code?: string,
	): Promise<{ url: string }> {
		const acceptedTerms = requireSalesConsent(consent);
		const pack = await prisma.creditPack.findUnique({ where: { id: packId } });
		if (!pack?.isActive) {
			throw new ValidationError("Ce pack n'est pas disponible à l'achat");
		}
		if (!pack.stripePriceId) {
			throw new ValidationError("Ce pack n'est pas encore en vente");
		}

		const user = await prisma.user.findUnique({ where: { id: userId } });
		if (!user) throw new NotFoundError("Utilisateur", userId);

		// Avant Checkout : un pack payé n'est jamais tronqué au webhook.
		assertPackFitsCap(user, pack);

		const quote = await promotionService.quote({
			kind: "CREDIT_PACK",
			itemId: pack.id,
			listPriceCents: pack.priceCents,
			userId: user.id,
			code,
		});
		const stripe = this.stripeFactory();
		const customerId = await this.ensureCustomerId(stripe, user);
		const discounts = await this.discountsFor(stripe, quote);

		const base = appBaseUrl();
		const session = await stripe.checkout.sessions.create({
			mode: "payment",
			customer: customerId,
			client_reference_id: user.id,
			line_items: [{ price: pack.stripePriceId, quantity: 1 }],
			...(discounts ? { discounts } : {}),
			metadata: { userId: user.id, creditPackId: pack.id },
			success_url: `${base}/profile?checkout=success`,
			cancel_url: `${base}/profile?checkout=cancel`,
		});
		if (!session.id || !session.url) {
			throw new ValidationError("Impossible d'ouvrir le paiement");
		}

		await this.createPendingOrder({
			userId: user.id,
			status: "PENDING",
			kind: "CREDIT_PACK",
			creditPackId: pack.id,
			productLabel: pack.name,
			...promoOrderData(quote),
			currency: "eur",
			stripeSessionId: session.id,
			stripePriceId: pack.stripePriceId,
			downloadCredits: pack.downloadCredits,
			freeDownloads: pack.freeDownloads,
			...acceptedTerms,
		});

		return { url: session.url };
	}

	/**
	 * Remise à appliquer au Checkout : coupon Stripe éphémère du montant exact calculé par le serveur
	 * (le Price d'origine reste sur la ligne, la vérification du webhook ne change pas).
	 */
	private async discountsFor(
		stripe: StripeBillingClient,
		quote: PromotionQuote,
	): Promise<Stripe.Checkout.SessionCreateParams.Discount[] | undefined> {
		if (quote.discountCents <= 0 || !quote.promotionId) return undefined;
		const coupon = await stripe.coupons.create({
			amount_off: quote.discountCents,
			currency: "eur",
			duration: "once",
			max_redemptions: 1,
			name: (quote.promotion?.name ?? "Promotion").slice(0, 40),
			metadata: { promotionId: quote.promotionId },
		});
		return [{ coupon: coupon.id }];
	}

	/** Crée la commande en attente ; avec promo, plafonds revérifiés sous verrou dans la même transaction. */
	private async createPendingOrder(data: Prisma.OrderUncheckedCreateInput): Promise<void> {
		const { promotionId, userId } = data;
		if (!promotionId || !userId) {
			await prisma.order.create({ data });
			return;
		}
		await prisma.$transaction(async (tx) => {
			await promotionService.reserve(tx, promotionId, userId);
			await tx.order.create({ data });
		});
	}

	/** Client Stripe rattaché au compte (créé au premier achat). */
	private async ensureCustomerId(
		stripe: StripeBillingClient,
		user: { id: string; email: string; customerId: string | null },
	): Promise<string> {
		if (user.customerId) return user.customerId;
		const customer = await stripe.customers.create({
			email: user.email,
			metadata: { userId: user.id },
		});
		await prisma.user.update({
			where: { id: user.id },
			data: { customerId: customer.id },
		});
		return customer.id;
	}

	/** Ouvre un Checkout hébergé pour débloquer un template premium (prix unique, compte connecté). */
	async createTemplateUnlockCheckout(
		userId: string,
		templateId: string,
		consent: SalesConsent,
		returnPath?: string,
		code?: string,
	): Promise<{ url: string }> {
		const acceptedTerms = requireSalesConsent(consent);
		if (returnPath !== undefined && !SAFE_RETURN_PATH.test(returnPath)) {
			throw new ValidationError("Chemin de retour invalide");
		}
		const template = await prisma.cVTemplate.findUnique({
			where: { id: templateId },
			select: {
				id: true,
				name: true,
				slug: true,
				isActive: true,
				isPremium: true,
				priceCents: true,
				stripePriceId: true,
				unlockGifts: true,
			},
		});
		if (!template?.isActive || !template.isPremium) {
			throw new ValidationError("Ce modèle n'est pas disponible à l'achat");
		}
		if (!template.stripePriceId || !template.priceCents || template.priceCents < 1) {
			throw new ValidationError("Ce modèle n'est pas encore en vente");
		}

		const user = await prisma.user.findUnique({ where: { id: userId } });
		if (!user) throw new NotFoundError("Utilisateur", userId);

		const already = await prisma.unlockedTemplate.findUnique({
			where: { userId_templateId: { userId, templateId } },
			select: { id: true },
		});
		if (already) {
			throw new ConflictError("TEMPLATE_ALREADY_UNLOCKED", "Template already unlocked");
		}

		const quote = await promotionService.quote({
			kind: "TEMPLATE_UNLOCK",
			itemId: template.id,
			listPriceCents: template.priceCents,
			userId: user.id,
			code,
		});
		const stripe = this.stripeFactory();
		const customerId = await this.ensureCustomerId(stripe, user);
		const discounts = await this.discountsFor(stripe, quote);
		const gifts = parseUnlockGifts(template.unlockGifts);

		const base = appBaseUrl();
		const backPath = returnPath ?? `/modeles/${template.slug}`;
		const session = await stripe.checkout.sessions.create({
			mode: "payment",
			customer: customerId,
			client_reference_id: user.id,
			line_items: [{ price: template.stripePriceId, quantity: 1 }],
			...(discounts ? { discounts } : {}),
			metadata: { userId: user.id, templateId: template.id },
			success_url: `${base}${backPath}?checkout=success`,
			cancel_url: `${base}${backPath}?checkout=cancel`,
		});
		if (!session.id || !session.url) {
			throw new ValidationError("Impossible d'ouvrir le paiement");
		}

		await this.createPendingOrder({
			userId: user.id,
			status: "PENDING",
			kind: "TEMPLATE_UNLOCK",
			templateId: template.id,
			productLabel: template.name,
			...promoOrderData(quote),
			currency: "eur",
			stripeSessionId: session.id,
			stripePriceId: template.stripePriceId,
			downloadCredits: gifts?.downloadCredits ?? 0,
			freeDownloads: gifts?.freeDownloads ?? 0,
			...acceptedTerms,
		});

		return { url: session.url };
	}

	/** Ouvre un Checkout hébergé pour acheter 1 emplacement CV (prix = Price Stripe configuré). */
	async createCvSlotCheckout(
		userId: string,
		consent: SalesConsent,
		returnPath?: string,
		code?: string,
	): Promise<{ url: string }> {
		const acceptedTerms = requireSalesConsent(consent);
		if (returnPath !== undefined && !SAFE_RETURN_PATH.test(returnPath)) {
			throw new ValidationError("Chemin de retour invalide");
		}
		const offer = await requireCvSlotOffer();

		const user = await prisma.user.findUnique({ where: { id: userId } });
		if (!user) throw new NotFoundError("Utilisateur", userId);

		const quote = await promotionService.quote({
			kind: "CV_SLOT",
			itemId: null,
			listPriceCents: offer.priceCents,
			userId: user.id,
			code,
		});
		const stripe = this.stripeFactory();
		const customerId = await this.ensureCustomerId(stripe, user);
		const discounts = await this.discountsFor(stripe, quote);

		const base = appBaseUrl();
		const backPath = returnPath ?? "/profile";
		const session = await stripe.checkout.sessions.create({
			mode: "payment",
			customer: customerId,
			client_reference_id: user.id,
			line_items: [{ price: offer.stripePriceId, quantity: 1 }],
			...(discounts ? { discounts } : {}),
			metadata: { userId: user.id, cvSlot: "1" },
			success_url: `${base}${backPath}?checkout=success`,
			cancel_url: `${base}${backPath}?checkout=cancel`,
		});
		if (!session.id || !session.url) {
			throw new ValidationError("Impossible d'ouvrir le paiement");
		}

		await this.createPendingOrder({
			userId: user.id,
			status: "PENDING",
			kind: "CV_SLOT",
			productLabel: CV_SLOT_PRODUCT_LABEL,
			...promoOrderData(quote),
			currency: "eur",
			stripeSessionId: session.id,
			stripePriceId: offer.stripePriceId,
			cvSlots: 1,
			...acceptedTerms,
		});

		return { url: session.url };
	}

	/**
	 * Passe la commande en payée et ajoute 1 emplacement CV une seule fois (idempotent par session).
	 * Le prix payé doit être celui de l'offre emplacement.
	 */
	async fulfillPaidCvSlotSession(
		input: FulfillPaidCvSlotInput,
	): Promise<{ alreadyFulfilled: boolean }> {
		const sessionId = input.stripeSessionId.trim();
		if (!sessionId) {
			throw new ValidationError("Session Stripe manquante");
		}

		const offer = await requireCvSlotOffer();
		if (offer.stripePriceId !== input.paidPriceId) {
			throw new ValidationError("Le prix payé ne correspond pas à un emplacement de CV");
		}

		const user = await prisma.user.findUnique({
			where: { id: input.userId },
			select: { id: true, customerId: true },
		});
		if (!user) throw new NotFoundError("Utilisateur", input.userId);

		const customerId = input.customerId?.trim() || null;
		const amountCents =
			input.amountCents != null && input.amountCents >= 0 ? input.amountCents : offer.priceCents;
		const paymentIntentId = input.paymentIntentId?.trim() || null;
		const currency = input.currency?.trim() || "eur";

		try {
			const outcome = await prisma.$transaction(async (tx) => {
				const existing = await tx.order.findUnique({ where: { stripeSessionId: sessionId } });
				if (existing && isSettledStatus(existing.status)) {
					return "already" as const;
				}
				if (existing && existing.kind !== "CV_SLOT") {
					throw new ValidationError("La commande ne correspond pas à un emplacement de CV");
				}

				if (existing) {
					const updated = await tx.order.updateMany({
						where: { id: existing.id, status: { in: ["PENDING", "EXPIRED"] } },
						data: {
							status: "PAID",
							amountCents,
							currency,
							stripePriceId: input.paidPriceId,
							cvSlots: 1,
							paidAt: new Date(),
							...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
						},
					});
					if (updated.count === 0) return "already" as const;
				} else {
					await tx.order.create({
						data: {
							userId: user.id,
							status: "PAID",
							kind: "CV_SLOT",
							productLabel: CV_SLOT_PRODUCT_LABEL,
							amountCents,
							currency,
							stripeSessionId: sessionId,
							stripePaymentIntentId: paymentIntentId,
							stripePriceId: input.paidPriceId,
							cvSlots: 1,
							paidAt: new Date(),
						},
					});
				}

				await tx.user.update({
					where: { id: user.id },
					data: {
						extraStorageSlots: { increment: 1 },
						...(!user.customerId && customerId ? { customerId } : {}),
					},
				});
				return "granted" as const;
			});
			return { alreadyFulfilled: outcome === "already" };
		} catch (err) {
			if (err instanceof ValidationError) throw err;
			if (!isUniqueConstraint(err)) throw err;
			const existing = await prisma.order.findUnique({ where: { stripeSessionId: sessionId } });
			if (existing && isSettledStatus(existing.status)) return { alreadyFulfilled: true };
			throw err;
		}
	}

	/**
	 * Passe la commande en payée et débloque le template une seule fois, avec ses cadeaux.
	 * Le prix payé doit être celui du template. Déjà débloqué (cadeau admin, double achat) :
	 * la commande est payée mais aucun cadeau n'est redonné.
	 */
	async fulfillPaidTemplateSession(
		input: FulfillPaidTemplateInput,
	): Promise<{ alreadyFulfilled: boolean }> {
		const sessionId = input.stripeSessionId.trim();
		if (!sessionId) {
			throw new ValidationError("Session Stripe manquante");
		}

		const template = await prisma.cVTemplate.findUnique({
			where: { id: input.templateId },
			select: { id: true, name: true, priceCents: true, stripePriceId: true, unlockGifts: true },
		});
		if (!template) throw new NotFoundError("CV_TEMPLATE", input.templateId);
		if (!template.stripePriceId || template.stripePriceId !== input.paidPriceId) {
			throw new ValidationError("Le prix payé ne correspond pas au modèle");
		}

		const user = await prisma.user.findUnique({
			where: { id: input.userId },
			select: { id: true, customerId: true },
		});
		if (!user) throw new NotFoundError("Utilisateur", input.userId);

		const customerId = input.customerId?.trim() || null;
		const amountCents =
			input.amountCents != null && input.amountCents >= 0
				? input.amountCents
				: (template.priceCents ?? 0);
		const paymentIntentId = input.paymentIntentId?.trim() || null;
		const currency = input.currency?.trim() || "eur";
		const gifts = parseUnlockGifts(template.unlockGifts);

		try {
			const outcome = await prisma.$transaction(async (tx) => {
				const existing = await tx.order.findUnique({ where: { stripeSessionId: sessionId } });
				if (existing && isSettledStatus(existing.status)) {
					return "already" as const;
				}
				if (existing?.templateId && existing.templateId !== template.id) {
					throw new ValidationError("Le modèle payé ne correspond pas à la commande");
				}

				const alreadyUnlocked = await tx.unlockedTemplate.findUnique({
					where: { userId_templateId: { userId: user.id, templateId: template.id } },
					select: { id: true },
				});
				// Cadeaux tronqués au plafond (le template, lui, est payé et débloqué en entier).
				const balances = await tx.user.findUniqueOrThrow({
					where: { id: user.id },
					select: { downloadCredits: true, freeDownloadsRemaining: true },
				});
				const { freeDownloads: freeGift, downloadCredits: creditGift } = clampGifts(balances, {
					freeDownloads: alreadyUnlocked ? 0 : (gifts?.freeDownloads ?? 0),
					downloadCredits: alreadyUnlocked ? 0 : (gifts?.downloadCredits ?? 0),
				});

				const paidData = {
					status: "PAID" as const,
					amountCents,
					currency,
					stripePriceId: input.paidPriceId,
					downloadCredits: creditGift,
					freeDownloads: freeGift,
					paidAt: new Date(),
					...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
				};

				if (existing) {
					const updated = await tx.order.updateMany({
						where: { id: existing.id, status: { in: ["PENDING", "EXPIRED"] } },
						data: paidData,
					});
					if (updated.count === 0) return "already" as const;
				} else {
					await tx.order.create({
						data: {
							...paidData,
							userId: user.id,
							kind: "TEMPLATE_UNLOCK",
							templateId: template.id,
							productLabel: template.name,
							stripeSessionId: sessionId,
						},
					});
				}

				if (!alreadyUnlocked) {
					await tx.unlockedTemplate.create({
						data: { userId: user.id, templateId: template.id, method: "STRIPE" },
					});
				}

				if (creditGift > 0 || freeGift > 0 || (!user.customerId && customerId)) {
					await tx.user.update({
						where: { id: user.id },
						data: {
							...(creditGift > 0 ? { downloadCredits: { increment: creditGift } } : {}),
							...(freeGift > 0 ? { freeDownloadsRemaining: { increment: freeGift } } : {}),
							...(!user.customerId && customerId ? { customerId } : {}),
						},
					});
				}

				if (freeGift > 0) {
					await tx.downloadGrant.create({
						data: {
							userId: user.id,
							reason: unlockGrantReason(template.id),
							amount: freeGift,
						},
					});
				}

				return "unlocked" as const;
			});
			return { alreadyFulfilled: outcome === "already" };
		} catch (err) {
			if (err instanceof ValidationError) throw err;
			if (!isUniqueConstraint(err)) throw err;
			const existing = await prisma.order.findUnique({ where: { stripeSessionId: sessionId } });
			if (existing && isSettledStatus(existing.status)) return { alreadyFulfilled: true };
			throw err;
		}
	}

	/**
	 * Passe la commande en payée et crédite le pack une seule fois.
	 * Le prix payé doit être celui du pack. Le montant encaissé est figé sur la commande.
	 */
	async fulfillPaidPackSession(
		input: FulfillPaidPackInput,
	): Promise<{ alreadyFulfilled: boolean }> {
		const sessionId = input.stripeSessionId.trim();
		if (!sessionId) {
			throw new ValidationError("Session Stripe manquante");
		}

		const pack = await prisma.creditPack.findUnique({ where: { id: input.creditPackId } });
		if (!pack) throw new NotFoundError("Pack de crédits", input.creditPackId);
		if (!pack.stripePriceId || pack.stripePriceId !== input.paidPriceId) {
			throw new ValidationError("Le prix payé ne correspond pas au pack");
		}

		const user = await prisma.user.findUnique({
			where: { id: input.userId },
			select: { id: true, customerId: true },
		});
		if (!user) throw new NotFoundError("Utilisateur", input.userId);

		const customerId = input.customerId?.trim() || null;
		const amountCents =
			input.amountCents != null && input.amountCents >= 0 ? input.amountCents : pack.priceCents;
		const paymentIntentId = input.paymentIntentId?.trim() || null;
		const currency = input.currency?.trim() || "eur";

		try {
			const outcome = await prisma.$transaction(async (tx) => {
				const existing = await tx.order.findUnique({ where: { stripeSessionId: sessionId } });
				if (existing && isSettledStatus(existing.status)) {
					return "already" as const;
				}
				if (existing?.creditPackId && existing.creditPackId !== pack.id) {
					throw new ValidationError("Le pack payé ne correspond pas à la commande");
				}

				if (existing) {
					const updated = await tx.order.updateMany({
						where: { id: existing.id, status: { in: ["PENDING", "EXPIRED"] } },
						data: {
							status: "PAID",
							amountCents,
							currency,
							stripePriceId: input.paidPriceId,
							downloadCredits: pack.downloadCredits,
							freeDownloads: pack.freeDownloads,
							paidAt: new Date(),
							...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
						},
					});
					if (updated.count === 0) return "already" as const;
				} else {
					await tx.order.create({
						data: {
							userId: user.id,
							status: "PAID",
							kind: "CREDIT_PACK",
							creditPackId: pack.id,
							productLabel: pack.name,
							amountCents,
							currency,
							stripeSessionId: sessionId,
							stripePaymentIntentId: paymentIntentId,
							stripePriceId: input.paidPriceId,
							downloadCredits: pack.downloadCredits,
							freeDownloads: pack.freeDownloads,
							paidAt: new Date(),
						},
					});
				}

				await tx.user.update({
					where: { id: user.id },
					data: {
						downloadCredits: { increment: pack.downloadCredits },
						...(pack.freeDownloads > 0
							? { freeDownloadsRemaining: { increment: pack.freeDownloads } }
							: {}),
						...(!user.customerId && customerId ? { customerId } : {}),
					},
				});
				return "credited" as const;
			});
			return { alreadyFulfilled: outcome === "already" };
		} catch (err) {
			if (err instanceof ValidationError) throw err;
			if (!isUniqueConstraint(err)) throw err;
			const existing = await prisma.order.findUnique({ where: { stripeSessionId: sessionId } });
			if (existing && isSettledStatus(existing.status)) return { alreadyFulfilled: true };
			throw err;
		}
	}

	/** Session abandonnée ou paiement asynchrone échoué. Une commande déjà payée reste payée. */
	async expireUnpaidSession(stripeSessionId: string): Promise<void> {
		const sessionId = stripeSessionId.trim();
		if (!sessionId) return;
		await prisma.order.updateMany({
			where: { stripeSessionId: sessionId, status: "PENDING" },
			data: { status: "EXPIRED" },
		});
	}

	/**
	 * Aligne la commande sur un remboursement Stripe.
	 * Intégral : reprend les crédits encore disponibles, une seule fois (plancher 0).
	 * Partiel : statut et montant seulement.
	 */
	async applyChargeRefund(input: ChargeRefundInput): Promise<{ applied: boolean }> {
		const paymentIntentId = input.paymentIntentId.trim();
		if (!paymentIntentId) {
			throw new ValidationError("PaymentIntent manquant");
		}

		const order = await prisma.order.findUnique({
			where: { stripePaymentIntentId: paymentIntentId },
		});
		if (!order) throw new NotFoundError("Commande", paymentIntentId);

		const fully =
			input.fullyRefunded ||
			(order.amountCents > 0 && input.amountRefundedCents >= order.amountCents);

		if (!fully) {
			await prisma.order.updateMany({
				where: { id: order.id, status: { not: "REFUNDED" } },
				data: {
					status: "PARTIALLY_REFUNDED",
					refundedAmountCents: input.amountRefundedCents,
					refundedAt: order.refundedAt ?? new Date(),
				},
			});
			return { applied: true };
		}

		await prisma.$transaction(async (tx) => {
			const current = await tx.order.findUnique({ where: { id: order.id } });
			if (!current) return;
			if (current.status === "REFUNDED") {
				await tx.order.update({
					where: { id: current.id },
					data: { refundedAmountCents: input.amountRefundedCents },
				});
				return;
			}

			const user = current.userId
				? await tx.user.findUnique({
						where: { id: current.userId },
						select: {
							id: true,
							downloadCredits: true,
							freeDownloadsRemaining: true,
							maxCvs: true,
							extraStorageSlots: true,
						},
					})
				: null;
			// Emplacement CV : repris dans la limite des CV existants (aucune suppression de données).
			let slotsToTake = 0;
			if (user && current.kind === "CV_SLOT" && current.cvSlots > 0) {
				const cvCount = await tx.cV.count({ where: { userId: user.id } });
				slotsToTake = Math.min(
					current.cvSlots,
					Math.max(0, user.extraStorageSlots),
					Math.max(0, cvLimit(user) - cvCount),
				);
			}
			const creditsToTake = user
				? Math.min(current.downloadCredits, Math.max(0, user.downloadCredits))
				: 0;
			const freeToTake = user
				? Math.min(current.freeDownloads, Math.max(0, user.freeDownloadsRemaining))
				: 0;

			const won = await tx.order.updateMany({
				where: { id: current.id, status: { not: "REFUNDED" } },
				data: {
					status: "REFUNDED",
					refundedAmountCents: input.amountRefundedCents,
					refundedAt: current.refundedAt ?? new Date(),
					creditsReclaimed: creditsToTake,
					freeReclaimed: freeToTake,
					slotsReclaimed: slotsToTake,
				},
			});
			if (won.count !== 1) return;

			// Remboursement intégral d'un unlock : on retire l'accès acquis par ce paiement
			// (un unlock cadeau / crédits préexistant n'est pas touché).
			if (current.kind === "TEMPLATE_UNLOCK" && current.templateId && current.userId) {
				await tx.unlockedTemplate.deleteMany({
					where: { userId: current.userId, templateId: current.templateId, method: "STRIPE" },
				});
			}

			if (!user) return;
			if (creditsToTake === 0 && freeToTake === 0 && slotsToTake === 0) return;

			await tx.user.update({
				where: { id: user.id },
				data: {
					...(slotsToTake > 0 ? { extraStorageSlots: { decrement: slotsToTake } } : {}),
					...(creditsToTake > 0 ? { downloadCredits: { decrement: creditsToTake } } : {}),
					...(freeToTake > 0 ? { freeDownloadsRemaining: { decrement: freeToTake } } : {}),
				},
			});
		});

		// Impression invité remboursée : le lien ne donne plus rien, fichier et snapshot supprimés.
		if (order.kind === "GUEST_PDF") {
			await guestPdfService.revokeOnRefund(order.id);
		}

		return { applied: true };
	}

	/** Vérifie la signature puis fait suivre l'état de la commande. */
	async handleWebhook(
		rawBody: Buffer,
		signature: string,
	): Promise<{ ignored: boolean; alreadyFulfilled?: boolean }> {
		const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
		if (!secret) {
			throw new ValidationError("Webhook Stripe non configuré");
		}
		if (!signature.trim()) {
			throw new ValidationError("Signature Stripe manquante");
		}

		const stripe = this.stripeFactory();
		let event: Stripe.Event;
		try {
			event = stripe.webhooks.constructEvent(rawBody, signature, secret);
		} catch {
			throw new ValidationError("Signature Stripe invalide");
		}

		switch (event.type) {
			case "checkout.session.completed":
				return this.onCheckoutCompleted(event.data.object);
			case "checkout.session.expired":
			case "checkout.session.async_payment_failed": {
				const session = event.data.object;
				if (!session.id) throw new ValidationError("Session Stripe incomplète");
				await this.expireUnpaidSession(session.id);
				return { ignored: false };
			}
			case "charge.refunded": {
				const charge = event.data.object;
				const paymentIntentId = paymentIntentIdFromCharge(charge);
				if (!paymentIntentId) throw new ValidationError("PaymentIntent manquant");
				await this.applyChargeRefund({
					paymentIntentId,
					amountRefundedCents: charge.amount_refunded ?? 0,
					fullyRefunded: charge.refunded === true,
				});
				return { ignored: false };
			}
			default:
				return { ignored: true };
		}
	}

	/** Impression invité : pas de compte, la commande est retrouvée par session et jeton. */
	private async onGuestCheckoutCompleted(
		session: Stripe.Checkout.Session,
		guestToken: string,
	): Promise<{ ignored: boolean; alreadyFulfilled?: boolean }> {
		if (!session.id) throw new ValidationError("Session Stripe incomplète");
		const full = await this.stripeFactory().checkout.sessions.retrieve(session.id, {
			expand: ["line_items"],
		});
		const paidPriceId = priceIdFromSession(full);
		if (!paidPriceId) {
			throw new ValidationError("Prix Stripe manquant sur la session");
		}
		const result = await guestPdfService.fulfillPaidSession({
			stripeSessionId: session.id,
			guestToken,
			paidPriceId,
			amountCents: typeof full.amount_total === "number" ? full.amount_total : null,
			paymentIntentId: paymentIntentIdFromSession(full),
			currency: full.currency,
			email: full.customer_details?.email ?? null,
		});
		return { ignored: false, alreadyFulfilled: result.alreadyFulfilled };
	}

	private async onCheckoutCompleted(
		session: Stripe.Checkout.Session,
	): Promise<{ ignored: boolean; alreadyFulfilled?: boolean }> {
		if (session.payment_status !== "paid") {
			return { ignored: true };
		}

		const guestToken = session.metadata?.guestToken?.trim();
		if (guestToken) return this.onGuestCheckoutCompleted(session, guestToken);

		const userId = session.metadata?.userId?.trim();
		const creditPackId = session.metadata?.creditPackId?.trim();
		const templateId = session.metadata?.templateId?.trim();
		const isCvSlot = session.metadata?.cvSlot === "1";
		if (!session.id || !userId || (!creditPackId && !templateId && !isCvSlot)) {
			throw new ValidationError("Session Stripe incomplète");
		}

		const stripe = this.stripeFactory();
		const full = await stripe.checkout.sessions.retrieve(session.id, {
			expand: ["line_items"],
		});
		const paidPriceId = priceIdFromSession(full);
		if (!paidPriceId) {
			throw new ValidationError("Prix Stripe manquant sur la session");
		}

		const common = {
			stripeSessionId: session.id,
			userId,
			paidPriceId,
			customerId: customerIdFromSession(full),
			amountCents: typeof full.amount_total === "number" ? full.amount_total : null,
			paymentIntentId: paymentIntentIdFromSession(full),
			currency: full.currency,
		};
		const result = isCvSlot
			? await this.fulfillPaidCvSlotSession(common)
			: templateId
				? await this.fulfillPaidTemplateSession({ ...common, templateId })
				: await this.fulfillPaidPackSession({ ...common, creditPackId: creditPackId as string });
		return { ignored: false, alreadyFulfilled: result.alreadyFulfilled };
	}
}

export const stripeCheckoutService = new StripeCheckoutService();
