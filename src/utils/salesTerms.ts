/**
 * Version des conditions générales de vente (`/cgv`), partagée entre le client et le serveur.
 * À changer dès que le texte des CGV ou celui des cases ci-dessous est modifié : la version
 * enregistrée sur la commande prouve ce que l'acheteur a accepté.
 */
export const CGV_VERSION = "2026-12-24";

/** Le PDF sans compte est fourni aussitôt ; les autres achats s'utilisent dans le temps. */
export type SalesConsentVariant = "GUEST_PDF" | "ACCOUNT";

/** Accord envoyé au Checkout ; le serveur refuse s'il est incomplet ou périmé. */
export type SalesConsent = {
	termsAccepted: boolean;
	immediateExecutionAccepted: boolean;
	termsVersion: string;
};

export const IMMEDIATE_EXECUTION_LABELS: Record<SalesConsentVariant, string> = {
	GUEST_PDF:
		"Je demande la fourniture immédiate de mon PDF et je reconnais perdre mon droit de rétractation dès qu'elle commence.",
	ACCOUNT:
		"Je demande à utiliser mon achat immédiatement. Si je me rétracte dans les 14 jours, la part déjà utilisée ne me sera pas remboursée. Je reconnais perdre ce droit si le service est entièrement exécuté.",
};
