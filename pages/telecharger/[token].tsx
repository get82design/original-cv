import { trpc } from "@utils/trpc";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { Button } from "primereact/button";
import { getClientErrorMessage } from "@/utils/clientError";

const POLL_MS = 2500;

/**
 * Retour de Stripe pour une impression sans compte : suit la génération puis propose le PDF.
 * L'accès repose sur le jeton secret de l'URL (le même lien est envoyé par email).
 */
export default function GuestDownloadPage() {
	const router = useRouter();
	const token = typeof router.query.token === "string" ? router.query.token : "";
	const utils = trpc.useUtils();

	const statusQuery = trpc.guest.status.useQuery(
		{ token },
		{
			enabled: router.isReady && token.length > 0,
			retry: false,
			// On suit tant que ça n'est pas terminé (le webhook peut arriver après la redirection).
			refetchInterval: (query) => {
				const status = query.state.data?.status;
				return status === "AWAITING_PAYMENT" || status === "PENDING" || status === "RUNNING"
					? POLL_MS
					: false;
			},
		},
	);
	const retryMutation = trpc.guest.retry.useMutation({
		onSuccess: () => utils.guest.status.invalidate({ token }),
	});

	const status = statusQuery.data?.status;
	const pdfUrl = statusQuery.data?.pdfUrl ?? null;

	let body: React.ReactNode;
	if (statusQuery.isError) {
		body = (
			<p className="m-0 text-sm text-red-600">
				{getClientErrorMessage(statusQuery.error, "Ce lien n'est pas valide.")}
			</p>
		);
	} else if (
		!status ||
		status === "AWAITING_PAYMENT" ||
		status === "PENDING" ||
		status === "RUNNING"
	) {
		body = (
			<div className="flex flex-col items-center gap-3 text-center">
				<i className="pi pi-spin pi-spinner text-3xl text-primary dark:text-primary-dark" />
				<p className="m-0 text-sm text-zinc-700 dark:text-zinc-300">
					{status === "AWAITING_PAYMENT" || !status
						? "Confirmation du paiement…"
						: "Génération de votre CV en cours…"}
				</p>
				<p className="m-0 text-xs text-zinc-500 dark:text-zinc-400">
					Vous pouvez laisser cette page ouverte : le lien vous est aussi envoyé par email.
				</p>
			</div>
		);
	} else if (status === "READY" && pdfUrl) {
		body = (
			<div className="flex flex-col items-center gap-3 text-center">
				<p className="m-0 text-sm text-zinc-700 dark:text-zinc-300">Votre CV est prêt.</p>
				<a href={pdfUrl} download target="_blank" rel="noopener noreferrer">
					<Button
						type="button"
						label="Télécharger mon CV (PDF)"
						icon="pi pi-download"
						className="bg-primary hover:bg-primary-dark dark:bg-primary-dark dark:hover:bg-primary text-white dark:text-black font-semibold"
					/>
				</a>
				<p className="m-0 text-xs text-zinc-500 dark:text-zinc-400">
					Ce lien reste valable 30 jours, puis votre CV est supprimé. Pensez à enregistrer le
					fichier.
				</p>
				<p className="m-0 text-xs text-zinc-500 dark:text-zinc-400">
					Envie de retoucher votre CV ou d&apos;en garder une copie ?{" "}
					<Link href="/register" className="text-primary underline dark:text-primary-dark">
						Créer un compte gratuit
					</Link>
				</p>
			</div>
		);
	} else if (status === "FAILED") {
		body = (
			<div className="flex flex-col items-center gap-3 text-center">
				<p className="m-0 text-sm text-red-600">
					La génération a échoué. Votre paiement est conservé : vous pouvez relancer sans repayer.
				</p>
				<Button
					type="button"
					label="Relancer la génération"
					loading={retryMutation.isPending}
					onClick={() => retryMutation.mutate({ token })}
				/>
				{retryMutation.isError ? (
					<p className="m-0 text-xs text-red-600">
						{getClientErrorMessage(retryMutation.error, "Relance impossible.")}
					</p>
				) : null}
			</div>
		);
	} else if (status === "REFUNDED") {
		body = (
			<p className="m-0 text-sm text-zinc-700 dark:text-zinc-300">
				Cette commande a été remboursée : le CV n&apos;est plus disponible.
			</p>
		);
	} else {
		body = (
			<p className="m-0 text-sm text-zinc-700 dark:text-zinc-300">
				Ce lien a expiré : le CV a été supprimé de nos serveurs.{" "}
				<Link href="/cv/0" className="text-primary underline dark:text-primary-dark">
					Créer un nouveau CV
				</Link>
			</p>
		);
	}

	return (
		<>
			<Head>
				<title>Télécharger mon CV — OriginalCV</title>
				<meta name="robots" content="noindex, nofollow" />
			</Head>
			<main className="mx-auto flex min-h-[60vh] w-full max-w-lg flex-col items-center justify-center gap-4 px-6 py-12">
				<h1 className="m-0 text-xl font-semibold">Votre CV</h1>
				{body}
			</main>
		</>
	);
}
