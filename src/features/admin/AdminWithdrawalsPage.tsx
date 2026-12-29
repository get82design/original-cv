import { trpc } from "@utils/trpc";
import Link from "next/link";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { Button } from "primereact/button";
import { SelectButton } from "primereact/selectbutton";
import { useEffect, useState } from "react";
import { AppCard } from "@/components/card/AppCard";
import { TitleAppOne } from "@/components/title/TitleAppOne";
import { formatEuros } from "@/features/billing/PromoPrice";
import { getClientErrorMessage } from "@/utils/clientError";
import { formatIsoDay, formatParisDateTime, parisIsoDay } from "@/utils/withdrawal";
import { WithdrawalStatus } from "../../../generated/prisma/enums";

const STATUS_OPTIONS: { label: string; value: WithdrawalStatus | "ALL" }[] = [
	{ label: "À traiter", value: WithdrawalStatus.PENDING },
	{ label: "Traitées", value: WithdrawalStatus.PROCESSED },
	{ label: "Refusées", value: WithdrawalStatus.REJECTED },
	{ label: "Toutes", value: "ALL" },
];

const STATUS_LABELS: Record<WithdrawalStatus, string> = {
	PENDING: "À traiter",
	PROCESSED: "Traitée",
	REJECTED: "Refusée",
};

const RECEIPT_LABELS = {
	PENDING: "Accusé en cours",
	SENT: "Accusé envoyé",
	FAILED: "Accusé non envoyé",
} as const;

const PAGE_SIZE = 20;

/** Demandes de rétractation : suivi manuel, le remboursement se fait dans Stripe. */
export function AdminWithdrawalsPage() {
	const router = useRouter();
	const { data: session, status } = useSession();
	const isAdmin = session?.user?.role === "ADMIN";
	const [filter, setFilter] = useState<WithdrawalStatus | "ALL">(WithdrawalStatus.PENDING);
	const [page, setPage] = useState(1);
	const [error, setError] = useState<string | null>(null);
	const utils = trpc.useUtils();

	useEffect(() => {
		if (status === "loading") return;
		if (status !== "authenticated" || !isAdmin) void router.replace("/");
	}, [status, isAdmin, router]);

	const listQuery = trpc.admin.listWithdrawals.useQuery(
		{ page, pageSize: PAGE_SIZE, ...(filter === "ALL" ? {} : { status: filter }) },
		{ enabled: status === "authenticated" && isAdmin },
	);
	const updateMutation = trpc.admin.updateWithdrawalStatus.useMutation({
		onSuccess: () => {
			setError(null);
			void utils.admin.listWithdrawals.invalidate();
		},
		onError: (err) => setError(getClientErrorMessage(err, "Une erreur est survenue.")),
	});

	if (status !== "authenticated" || !isAdmin) {
		return (
			<div className="mx-auto max-w-6xl px-4 py-10">
				<p className="text-sm text-zinc-500">
					{status === "loading" ? "Chargement…" : "Accès réservé aux admins."}
				</p>
			</div>
		);
	}

	const total = listQuery.data?.total ?? 0;
	const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	const items = listQuery.data?.items ?? [];

	return (
		<div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
			<Link
				href="/admin"
				className="mb-2 inline-block text-xs text-zinc-500 hover:text-primary dark:hover:text-primary-dark"
			>
				← Dashboard
			</Link>
			<TitleAppOne
				firstPart="Admin"
				secondPart="Rétractations"
				withSpace
				classNameSize="text-3xl sm:text-4xl"
			/>

			<div className="my-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
				<p className="m-0">
					Aucun remboursement n’est automatique : faites-le dans Stripe, au plus tard 14 jours après
					la réception, puis marquez la demande comme traitée.
				</p>
				<p className="m-0 mt-1">
					Un remboursement partiel ne reprend pas les crédits : ajustez le solde du compte à la
					main.
				</p>
			</div>

			<div className="mb-4">
				<SelectButton
					value={filter}
					onChange={(e) => {
						if (e.value == null) return;
						setFilter(e.value as WithdrawalStatus | "ALL");
						setPage(1);
					}}
					options={STATUS_OPTIONS}
					optionLabel="label"
					optionValue="value"
					allowEmpty={false}
				/>
			</div>
			{error ? <p className="m-0 mb-3 text-sm text-red-600 dark:text-red-400">{error}</p> : null}

			<AppCard className="overflow-x-auto !p-0">
				<table className="w-full min-w-[60rem] border-collapse text-left text-sm">
					<thead>
						<tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-400">
							<th className="px-4 py-3 font-semibold">Reçue</th>
							<th className="px-3 py-3 font-semibold">Client</th>
							<th className="px-3 py-3 font-semibold">Déclaration</th>
							<th className="px-3 py-3 font-semibold">Commande liée</th>
							<th className="px-3 py-3 font-semibold">Montant suggéré</th>
							<th className="px-3 py-3 font-semibold">Statut</th>
						</tr>
					</thead>
					<tbody>
						{listQuery.isLoading || listQuery.isError || items.length === 0 ? (
							<tr>
								<td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
									{listQuery.isLoading
										? "Chargement…"
										: listQuery.isError
											? getClientErrorMessage(listQuery.error)
											: "Aucune demande."}
								</td>
							</tr>
						) : (
							items.map((row) => (
								<tr
									key={row.id}
									className="border-b border-zinc-100 align-top text-zinc-800 dark:border-zinc-800 dark:text-zinc-200"
								>
									<td className="px-4 py-3 text-xs">
										{formatParisDateTime(row.createdAt)}
										{row.status === "PENDING" ? (
											<span
												className={`mt-1 block font-semibold ${row.overdue ? "text-red-600 dark:text-red-400" : ""}`}
											>
												{row.overdue ? "En retard, limite : " : "À rembourser avant le "}
												{formatIsoDay(parisIsoDay(row.refundDeadline))}
											</span>
										) : null}
										<span className="mt-1 block font-mono text-zinc-500">{row.id}</span>
									</td>
									<td className="px-3 py-3 text-xs">
										{row.email ? (
											<>
												{row.firstName} {row.lastName}
												<span className="block break-all">{row.email}</span>
											</>
										) : (
											<span className="text-zinc-500">Compte supprimé</span>
										)}
										{row.userId ? (
											<Link
												href={`/admin/users/${row.userId}`}
												className="text-primary hover:underline dark:text-primary-dark"
											>
												Voir le compte
											</Link>
										) : null}
										<span
											className={`block ${row.receiptStatus === "FAILED" ? "text-red-600 dark:text-red-400" : "text-zinc-500"}`}
										>
											{RECEIPT_LABELS[row.receiptStatus]}
										</span>
									</td>
									<td className="px-3 py-3 text-xs">
										{row.productLabel ?? "Produit non précisé"}
										{row.purchaseDate ? (
											<span className="block">Achat du {formatIsoDay(row.purchaseDate)}</span>
										) : null}
										{row.purchaseReference ? (
											<span className="block break-all">Réf. {row.purchaseReference}</span>
										) : null}
									</td>
									<td className="px-3 py-3 text-xs">
										{row.order ? (
											<>
												{row.order.productLabel} — {formatEuros(row.order.amountCents)}
												{row.order.paidAt ? (
													<span className="block">
														Payée le {formatIsoDay(parisIsoDay(row.order.paidAt))}
													</span>
												) : null}
												<span className="block text-zinc-500">
													{row.order.termsVersion
														? `CGV acceptées : version du ${formatIsoDay(row.order.termsVersion)}`
														: "Aucun accord CGV enregistré"}
												</span>
												{row.order.stripeDashboardUrl ? (
													<a
														href={row.order.stripeDashboardUrl}
														target="_blank"
														rel="noreferrer"
														className="font-medium text-primary hover:underline dark:text-primary-dark"
													>
														Ouvrir dans Stripe
													</a>
												) : null}
											</>
										) : (
											<span className="text-zinc-500">Non identifiée : à rechercher à la main</span>
										)}
									</td>
									<td className="px-3 py-3 text-xs">
										{row.suggestedRefund ? (
											<>
												<span className="block text-sm font-semibold">
													{row.suggestedRefund.amountCents !== null
														? formatEuros(row.suggestedRefund.amountCents)
														: "À calculer"}
												</span>
												<span className="text-zinc-500">{row.suggestedRefund.note}</span>
											</>
										) : (
											"—"
										)}
									</td>
									<td className="px-3 py-3 text-xs">
										<span className="block font-medium">{STATUS_LABELS[row.status]}</span>
										<div className="mt-2 flex flex-col items-start gap-1.5">
											{row.status === "PENDING" ? (
												<>
													<Button
														type="button"
														size="small"
														label="Marquer traitée"
														disabled={updateMutation.isPending}
														onClick={() =>
															updateMutation.mutate({ id: row.id, status: "PROCESSED" })
														}
													/>
													<Button
														type="button"
														size="small"
														outlined
														label="Refuser"
														disabled={updateMutation.isPending}
														onClick={() =>
															updateMutation.mutate({ id: row.id, status: "REJECTED" })
														}
													/>
												</>
											) : (
												<Button
													type="button"
													size="small"
													text
													label="Remettre à traiter"
													disabled={updateMutation.isPending}
													onClick={() => updateMutation.mutate({ id: row.id, status: "PENDING" })}
												/>
											)}
										</div>
									</td>
								</tr>
							))
						)}
					</tbody>
				</table>
			</AppCard>

			{totalPages > 1 ? (
				<div className="mt-4 flex items-center justify-between gap-3">
					<p className="m-0 text-xs text-zinc-500">
						Page {page} / {totalPages}
					</p>
					<div className="flex gap-2">
						<Button
							type="button"
							size="small"
							outlined
							label="Précédent"
							disabled={page <= 1 || listQuery.isFetching}
							onClick={() => setPage((p) => Math.max(1, p - 1))}
						/>
						<Button
							type="button"
							size="small"
							outlined
							label="Suivant"
							disabled={page >= totalPages || listQuery.isFetching}
							onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
						/>
					</div>
				</div>
			) : null}
		</div>
	);
}
