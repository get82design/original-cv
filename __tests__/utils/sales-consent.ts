import { CGV_VERSION, type SalesConsent } from "../../src/utils/salesTerms";

/** Accord complet sur la version courante des CGV, exigé par les quatre Checkouts. */
export const SALES_CONSENT: SalesConsent = {
	termsAccepted: true,
	immediateExecutionAccepted: true,
	termsVersion: CGV_VERSION,
};
