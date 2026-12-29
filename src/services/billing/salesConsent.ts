import { CGV_VERSION, type SalesConsent } from "../../utils/salesTerms";
import { ValidationError } from "../errors";

/** Champs de preuve à enregistrer sur la commande. */
export type AcceptedTerms = { termsVersion: string; termsAcceptedAt: Date };

/**
 * Accord obligatoire avant tout Checkout en euros : CGV + demande d'exécution immédiate,
 * sur la version courante. La date retenue est celle du serveur.
 */
export function requireSalesConsent(consent: SalesConsent | null | undefined): AcceptedTerms {
	if (consent?.termsAccepted !== true || consent.immediateExecutionAccepted !== true) {
		throw new ValidationError(
			"Vous devez accepter les conditions générales de vente et cocher les deux cases avant de payer",
		);
	}
	if (consent.termsVersion !== CGV_VERSION) {
		throw new ValidationError(
			"Les conditions générales de vente ont changé. Rechargez la page pour les relire et les accepter.",
		);
	}
	return { termsVersion: CGV_VERSION, termsAcceptedAt: new Date() };
}
