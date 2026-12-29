import Head from "next/head";
import { WithdrawalPage } from "@/features/withdrawal/WithdrawalPage";

export default function RetractationRoute() {
	return (
		<>
			<Head>
				<title>Renoncer au contrat — OriginalCV</title>
				<meta
					name="description"
					content="Exercez votre droit de rétractation pour un achat effectué sur OriginalCV."
				/>
			</Head>
			<WithdrawalPage />
		</>
	);
}
