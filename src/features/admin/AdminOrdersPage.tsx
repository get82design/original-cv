import { trpc } from "@utils/trpc";
import Link from "next/link";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { SelectButton } from "primereact/selectbutton";
import { useEffect, useState } from "react";
import { AppCard } from "@/components/card/AppCard";
import { TitleAppOne } from "@/components/title/TitleAppOne";
import type { AdminDashboardPeriod } from "@/services/admin/adminDashboardService";
import { OrderStatus } from "../../../generated/prisma/enums";
import { AdminRevenueBookCard } from "./AdminRevenueBookCard";

const PERIOD_OPTIONS: { label: string; value: AdminDashboardPeriod }[] = [
	{ label: "24 h", value: "1d" },
	{ label: "7 j", value: "7d" },
	{ label: "30 j", value: "30d" },
	{ label: "90 j", value: "90d" },
	{ label: "1 an", value: "365d" },
	{ label: "Toujours", value: "all" },
];

const STATUS_OPTIONS: { label: string; value: OrderStatus | null }[] = [
	{ label: "Tous", value: null },
	{ label: "En attente", value: OrderStatus.PENDING },
	{ label: "Payée", value: OrderStatus.PAID },
	{ label: "Expirée", value: OrderStatus.EXPIRED },
	{ label: "Remboursée", value: OrderStatus.REFUNDED },
	{ label: "Remb. partiel", value: OrderStatus.PARTIALLY_REFUNDED },
];

function formatDate(d: Date | string | null | undefined) {
	if (!d) return "—";
	const date = typeof d === "string" ? new Date(d) : d;
	return date.toLocaleString("fr-FR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

function formatEuros(cents: number) {
	return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}

function statusLabel(status: OrderStatus) {
	switch (status) {
		case "PENDING":
			return "En attente";
		case "PAID":
			return "Payée";
		case "EXPIRED":
			return "Expirée";
		case "REFUNDED":
			return "Remboursée";
		case "PARTIALLY_REFUNDED":
			return "Remb. partiel";
		default:
			return status;
	}
}

function creditsSummary(row: {
	status: OrderStatus;
	downloadCredits: number;
	freeDownloads: number;
	creditsReclaimed: number;
	freeReclaimed: number;
}) {
	const given = `${row.downloadCredits} crédit${row.downloadCredits > 1 ? "s" : ""}`;
	const free =
		row.freeDownloads > 0
			? ` · ${row.freeDownloads} offert${row.freeDownloads > 1 ? "s" : ""}`
			: "";
	if (row.status !== "REFUNDED") return { given: given + free, reclaimed: null };

	const shortPaid = Math.max(0, row.downloadCredits - row.creditsReclaimed);
	const shortFree = Math.max(0, row.freeDownloads - row.freeReclaimed);
	const shortfall = shortPaid + shortFree;
	const reclaimed = `Repris ${row.creditsReclaimed}${
		row.freeDownloads > 0 ? ` · ${row.freeReclaimed} offert` : ""
	}${shortfall > 0 ? ` · ${shortfall} déjà utilisé${shortfall > 1 ? "s" : ""}` : ""}`;
	return { given: given + free, reclaimed };
}

export function AdminOrdersPage() {
	const router = useRouter();
	const { data: session, status } = useSession();
	const isAdmin = session?.user?.role === "ADMIN";

	const [period, setPeriod] = useState<AdminDashboardPeriod>("7d");
	const [orderStatus, setOrderStatus] = useState<OrderStatus | null>(null);
	const [searchInput, setSearchInput] = useState("");
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);
	const pageSize = 20;

	useEffect(() => {
		if (status === "loading") return;
		if (status !== "authenticated" || !isAdmin) {
			void router.replace("/");
		}
	}, [status, isAdmin, router]);

	useEffect(() => {
		if (!router.isReady) return;
		const q = typeof router.query.search === "string" ? router.query.search : "";
		const periodQuery = router.query.period;
		if (q) {
			setSearchInput(q);
			setSearch(q);
		}
		if (
			periodQuery === "1d" ||
			periodQuery === "7d" ||
			periodQuery === "30d" ||
			periodQuery === "90d" ||
			periodQuery === "365d" ||
			periodQuery === "all"
		) {
			setPeriod(periodQuery);
		}
	}, [router.isReady, router.query.search, router.query.period]);

	useEffect(() => {
		const t = setTimeout(() => {
			setSearch(searchInput.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [searchInput]);

	const listQuery = trpc.admin.listOrders.useQuery(
		{
			period,
			page,
			pageSize,
			...(orderStatus ? { status: orderStatus } : {}),
			...(search ? { search } : {}),
		},
		{ enabled: status === "authenticated" && isAdmin },
	);

	const total = listQuery.data?.total ?? 0;
	const totalPages = Math.max(1, Math.ceil(total / pageSize));

	if (status === "loading") {
		return (
			<div className="mx-auto max-w-6xl px-4 py-10">
				<p className="text-sm text-zinc-500">Chargement…</p>
			</div>
		);
	}

	if (status !== "authenticated" || !isAdmin) {
		return (
			<div className="mx-auto max-w-6xl px-4 py-10">
				<p className="text-sm text-zinc-500">Accès réservé aux admins.</p>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
			<div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<Link
						href="/admin"
						className="mb-2 inline-block text-xs text-zinc-500 hover:text-primary dark:hover:text-primary-dark"
					>
						← Dashboard
					</Link>
					<TitleAppOne
						firstPart="Admin"
						secondPart="Commandes"
						withSpace
						classNameSize="text-3xl sm:text-4xl"
					/>
				</div>
				<p className="m-0 text-sm text-zinc-500 dark:text-zinc-400">
					{total} commande{total > 1 ? "s" : ""}
				</p>
			</div>

			<AdminRevenueBookCard />

			<div className="mb-4">
				<SelectButton
					value={period}
					onChange={(e) => {
						if (e.value == null) return;
						setPeriod(e.value as AdminDashboardPeriod);
						setPage(1);
					}}
					options={PERIOD_OPTIONS}
					optionLabel="label"
					optionValue="value"
					allowEmpty={false}
				/>
			</div>

			<AppCard className="admin-filters mb-4">
				<div className="flex flex-col gap-3 lg:flex-row lg:items-end">
					<div className="flex-1">
						<label htmlFor="admin-orders-search" className="mb-1 block text-xs text-zinc-500">
							Recherche
						</label>
						<div className="relative w-full">
							<i className="pi pi-search pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-sm text-zinc-500 dark:text-zinc-400" />
							<InputText
								id="admin-orders-search"
								value={searchInput}
								onChange={(e) => setSearchInput(e.target.value)}
								placeholder="Email du client…"
								className="w-full !pl-10"
							/>
						</div>
					</div>
					<div className="w-full lg:w-56">
						<label htmlFor="admin-orders-status" className="mb-1 block text-xs text-zinc-500">
							Statut
						</label>
						<Dropdown
							id="admin-orders-status"
							value={orderStatus}
							options={STATUS_OPTIONS}
							onChange={(e) => {
								setOrderStatus(e.value as OrderStatus | null);
								setPage(1);
							}}
							optionLabel="label"
							optionValue="value"
							className="w-full"
						/>
					</div>
				</div>
			</AppCard>

			<AppCard className="overflow-x-auto !p-0">
				<table className="w-full min-w-[56rem] border-collapse text-left text-sm">
					<thead>
						<tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-400">
							<th className="px-4 py-3 font-semibold">Date</th>
							<th className="px-3 py-3 font-semibold">Client</th>
							<th className="px-3 py-3 font-semibold">Pack</th>
							<th className="px-3 py-3 font-semibold">Montant</th>
							<th className="px-3 py-3 font-semibold">Statut</th>
							<th className="px-3 py-3 font-semibold">Crédits</th>
							<th className="px-3 py-3 font-semibold">Stripe</th>
						</tr>
					</thead>
					<tbody>
						{listQuery.isLoading ? (
							<tr>
								<td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
									Chargement…
								</td>
							</tr>
						) : (listQuery.data?.items.length ?? 0) === 0 ? (
							<tr>
								<td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
									Aucune commande.
								</td>
							</tr>
						) : (
							listQuery.data?.items.map((row) => {
								const credits = creditsSummary(row);
								return (
									<tr key={row.id} className="border-b border-zinc-100 dark:border-zinc-800">
										<td className="px-4 py-3 text-xs whitespace-nowrap text-zinc-500">
											{formatDate(row.createdAt)}
										</td>
										<td className="px-3 py-3">
											{row.userId ? (
												<Link
													href={`/admin/users/${row.userId}`}
													className="font-medium text-primary hover:underline dark:text-primary-dark"
												>
													{row.userEmail ?? "Anonyme"}
												</Link>
											) : (
												<span className="text-zinc-500">
													{row.customerEmail ? `Invité · ${row.customerEmail}` : "Anonyme"}
												</span>
											)}
										</td>
										<td className="px-3 py-3 text-zinc-800 dark:text-zinc-200">
											{row.productLabel}
										</td>
										<td className="px-3 py-3 whitespace-nowrap text-zinc-800 dark:text-zinc-200">
											{formatEuros(row.amountCents)}
											{row.refundedAmountCents > 0 ? (
												<span className="block text-xs text-zinc-500">
													remb. {formatEuros(row.refundedAmountCents)}
												</span>
											) : null}
										</td>
										<td className="px-3 py-3 text-xs font-medium text-zinc-800 dark:text-zinc-200">
											{statusLabel(row.status)}
										</td>
										<td className="px-3 py-3 text-xs text-zinc-600 dark:text-zinc-400">
											<span>{credits.given}</span>
											{credits.reclaimed ? (
												<span className="block text-zinc-500">{credits.reclaimed}</span>
											) : null}
										</td>
										<td className="px-3 py-3">
											<p className="m-0 font-mono text-xs text-zinc-500">{row.stripeSessionId}</p>
											{row.stripeDashboardUrl ? (
												<a
													href={row.stripeDashboardUrl}
													target="_blank"
													rel="noreferrer"
													className="text-xs font-medium text-primary hover:underline dark:text-primary-dark"
												>
													Dashboard
												</a>
											) : null}
										</td>
									</tr>
								);
							})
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
