import Link from "next/link";

/** Accès à la rétractation en ligne depuis le profil (affiché en permanence). */
export const ProfileWithdrawal = () => (
	<section className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-700 dark:bg-zinc-900/50">
		<p className="m-0 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
			Droit de rétractation
		</p>
		<p className="m-0 mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
			Vous disposez de 14 jours après un achat pour changer d’avis.
		</p>
		<Link
			href="/retractation"
			className="mt-3 inline-block text-sm text-primary hover:underline dark:text-primary-dark"
		>
			Renoncer au contrat ici
		</Link>
	</section>
);
