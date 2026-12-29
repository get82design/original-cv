import Link from "next/link";
import { Checkbox } from "primereact/checkbox";
import { type ReactNode, useId, useState } from "react";
import {
	CGV_VERSION,
	IMMEDIATE_EXECUTION_LABELS,
	type SalesConsent,
	type SalesConsentVariant,
} from "@/utils/salesTerms";

type SalesConsentGateProps = {
	variant: SalesConsentVariant;
	disabled?: boolean;
	className?: string;
	/** Reçoit l'accord complet, ou null tant que tout n'est pas coché (bouton à désactiver). */
	children: (consent: SalesConsent | null) => ReactNode;
};

/**
 * Cases obligatoires avant un paiement en euros, jamais cochées d'avance.
 * Confort d'affichage : le serveur refuse le Checkout sans accord complet.
 */
export const SalesConsentGate = ({
	variant,
	disabled = false,
	className = "",
	children,
}: SalesConsentGateProps) => {
	const id = useId();
	const [termsAccepted, setTermsAccepted] = useState(false);
	const [immediateAccepted, setImmediateAccepted] = useState(false);
	const consent: SalesConsent | null =
		termsAccepted && immediateAccepted
			? { termsAccepted: true, immediateExecutionAccepted: true, termsVersion: CGV_VERSION }
			: null;
	const labelClass = "m-0 cursor-pointer text-xs leading-snug text-zinc-600 dark:text-zinc-300";

	return (
		<div className={`flex flex-col gap-3 ${className}`}>
			<div className="flex flex-col gap-2">
				<div className="flex items-start gap-2">
					<Checkbox
						inputId={`${id}-terms`}
						checked={termsAccepted}
						disabled={disabled}
						onChange={(e) => setTermsAccepted(Boolean(e.checked))}
					/>
					<label htmlFor={`${id}-terms`} className={labelClass}>
						J’ai lu et j’accepte les{" "}
						<Link
							href="/cgv"
							target="_blank"
							className="text-primary underline dark:text-primary-dark"
						>
							conditions générales de vente
						</Link>
						.
					</label>
				</div>
				<div className="flex items-start gap-2">
					<Checkbox
						inputId={`${id}-immediate`}
						checked={immediateAccepted}
						disabled={disabled}
						onChange={(e) => setImmediateAccepted(Boolean(e.checked))}
					/>
					<label htmlFor={`${id}-immediate`} className={labelClass}>
						{IMMEDIATE_EXECUTION_LABELS[variant]}
					</label>
				</div>
			</div>
			{children(consent)}
		</div>
	);
};
