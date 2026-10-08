import type Stripe from "stripe";
import { prisma } from "../../../lib/prisma";
import { NotFoundError, ValidationError } from "../errors";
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
	webhooks: {
		constructEvent: (payload: Buffer, header: string, secret: string) => Stripe.Event;
	};
};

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
	async createCreditPackCheckout(userId: string, packId: string): Promise<{ url: string }> {
		const pack = await prisma.creditPack.findUnique({ where: { id: packId } });
		if (!pack?.isActive) {
			throw new ValidationError("Ce pack n'est pas disponible à l'achat");
		}
		if (!pack.stripePriceId) {
			throw new ValidationError("Ce pack n'est pas encore en vente");
		}

		const user = await prisma.user.findUnique({ where: { id: userId } });
		if (!user) throw new NotFoundError("Utilisateur", userId);

		const stripe = this.stripeFactory();
		let customerId = user.customerId;
		if (!customerId) {
			const customer = await stripe.customers.create({
				email: user.email,
				metadata: { userId: user.id },
			});
			customerId = customer.id;
			await prisma.user.update({
				where: { id: user.id },
				data: { customerId },
			});
		}

		const base = appBaseUrl();
		const session = await stripe.checkout.sessions.create({
			mode: "payment",
			customer: customerId,
			client_reference_id: user.id,
			line_items: [{ price: pack.stripePriceId, quantity: 1 }],
			metadata: { userId: user.id, creditPackId: pack.id },
			success_url: `${base}/profile?checkout=success`,
			cancel_url: `${base}/profile?checkout=cancel`,
		});
		if (!session.id || !session.url) {
			throw new ValidationError("Impossible d'ouvrir le paiement");
		}

		await prisma.order.create({
			data: {
				userId: user.id,
				status: "PENDING",
				kind: "CREDIT_PACK",
				creditPackId: pack.id,
				productLabel: pack.name,
				amountCents: pack.priceCents,
				currency: "eur",
				stripeSessionId: session.id,
				stripePriceId: pack.stripePriceId,
				downloadCredits: pack.downloadCredits,
				freeDownloads: pack.freeDownloads,
			},
		});

		return { url: session.url };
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
						select: { id: true, downloadCredits: true, freeDownloadsRemaining: true },
					})
				: null;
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
				},
			});
			if (won.count !== 1 || !user) return;
			if (creditsToTake === 0 && freeToTake === 0) return;

			await tx.user.update({
				where: { id: user.id },
				data: {
					...(creditsToTake > 0 ? { downloadCredits: { decrement: creditsToTake } } : {}),
					...(freeToTake > 0 ? { freeDownloadsRemaining: { decrement: freeToTake } } : {}),
				},
			});
		});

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

	private async onCheckoutCompleted(
		session: Stripe.Checkout.Session,
	): Promise<{ ignored: boolean; alreadyFulfilled?: boolean }> {
		if (session.payment_status !== "paid") {
			return { ignored: true };
		}

		const userId = session.metadata?.userId?.trim();
		const creditPackId = session.metadata?.creditPackId?.trim();
		if (!session.id || !userId || !creditPackId) {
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

		const result = await this.fulfillPaidPackSession({
			stripeSessionId: session.id,
			userId,
			creditPackId,
			paidPriceId,
			customerId: customerIdFromSession(full),
			amountCents: typeof full.amount_total === "number" ? full.amount_total : null,
			paymentIntentId: paymentIntentIdFromSession(full),
			currency: full.currency,
		});
		return { ignored: false, alreadyFulfilled: result.alreadyFulfilled };
	}
}

export const stripeCheckoutService = new StripeCheckoutService();
