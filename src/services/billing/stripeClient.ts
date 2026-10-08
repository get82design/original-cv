import Stripe from "stripe";
import { ValidationError } from "../errors";

/** Client Stripe (clé secrète). Checkout hébergé : pas de clé publique. */
export function getStripe(): Stripe {
	const key = process.env.STRIPE_SECRET_KEY?.trim();
	if (!key) {
		throw new ValidationError("Le paiement est indisponible");
	}
	return new Stripe(key);
}
