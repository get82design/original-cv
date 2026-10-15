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
import type { CreditSpendKind, CreditSpendMethod } from "../../../generated/prisma/enums";

const PERIOD_OPTIONS: { label: string; value: AdminDashboardPeriod }[] = [
	{ label: "24 h", value: "1d" },
	{ label: "7 j", value: "7d" },
	{ label: "30 j", value: "30d" },
	{ label: "90 j", value: "90d" },
	{ label: "1 an", value: "365d" },
	{ label: "Toujours", value: "all" },
];

const KIND_LABELS: Record<CreditSpendKind, string> = {
	CV_SLOT: "Emplacement CV",
	TEMPLATE_UNLOCK: "Modèle premium",
};

const KIND_OPTIONS: { label: string; value: CreditSpendKind | null }[] = [
	{ label: "Tous les achats", value: null },
	{ label: KIND_LABELS.CV_SLOT, value: "CV_SLOT" },
	{ label: KIND_LABELS.TEMPLATE_UNLOCK, value: "TEMPLATE_UNLOCK" },
];

const METHOD_LABELS: Record<CreditSpendMethod, string> = {
	PAID: "Crédits payants",
	FREE: "Crédits gratuits",
};

const METHOD_OPTIONS: { label: string; value: CreditSpendMethod | null }[] = [
	{ label: "Tous les soldes", value: null },
	{ label: METHOD_LABELS.PAID, value: "PAID" },
	{ label: METHOD_LABELS.FREE, value: "FREE" },
];

function formatDate(d: Date | string) {
	const date = typeof d === "string" ? new Date(d) : d;
	return date.toLocaleString("fr-FR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function AdminCreditSpendsPage() {
	const router = useRouter();
	const { data: session, status } = useSession();
	const isAdmin = session?.user?.role === "ADMIN";

	const [period, setPeriod] = useState<AdminDashboardPeriod>("30d");
	const [kind, setKind] = useState<CreditSpendKind | null>(null);
	const [method, setMethod] = useState<CreditSpendMethod | null>(null);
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
		const t = setTimeout(() => {
			setSearch(searchInput.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [searchInput]);

	const listQuery = trpc.admin.listCreditSpends.useQuery(
		{
			period,
			page,
			pageSize,
			...(kind ? { kind } : {}),
			...(method ? { method } : {}),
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
						secondPart="Achats en crédits"
						withSpace
						classNameSize="text-3xl sm:text-4xl"
					/>
					<p className="m-0 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
						Emplacements et modèles payés en crédits. Les usages IA restent sur la page IA.
					</p>
				</div>
				<p className="m-0 text-sm text-zinc-500 dark:text-zinc-400">
					{total} achat{total > 1 ? "s" : ""}
				</p>
			</div>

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

			{(listQuery.data?.breakdown.length ?? 0) > 0 ? (
				<div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{listQuery.data?.breakdown.map((row) => (
						<AppCard key={row.kind}>
							<p className="m-0 text-xs uppercase tracking-wide text-zinc-500">
								{KIND_LABELS[row.kind]}
							</p>
							<p className="m-0 mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
								{row.count} achat{row.count > 1 ? "s" : ""}
							</p>
							<p className="m-0 mt-1 text-xs text-zinc-500 dark:text-zinc-400">
								{row.paidCredits} crédit{row.paidCredits > 1 ? "s" : ""} payant
								{row.paidCredits > 1 ? "s" : ""} · {row.freeCredits} gratuit
								{row.freeCredits > 1 ? "s" : ""}
							</p>
						</AppCard>
					))}
				</div>
			) : null}

			<AppCard className="admin-filters mb-4">
				<div className="flex flex-col gap-3 lg:flex-row lg:items-end">
					<div className="flex-1">
						<label htmlFor="admin-spends-search" className="mb-1 block text-xs text-zinc-500">
							Recherche
						</label>
						<div className="relative w-full">
							<i className="pi pi-search pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-sm text-zinc-500 dark:text-zinc-400" />
							<InputText
								id="admin-spends-search"
								value={searchInput}
								onChange={(e) => setSearchInput(e.target.value)}
								placeholder="Email du client…"
								className="w-full !pl-10"
							/>
						</div>
					</div>
					<div className="w-full lg:w-52">
						<label htmlFor="admin-spends-kind" className="mb-1 block text-xs text-zinc-500">
							Achat
						</label>
						<Dropdown
							id="admin-spends-kind"
							value={kind}
							options={KIND_OPTIONS}
							onChange={(e) => {
								setKind(e.value as CreditSpendKind | null);
								setPage(1);
							}}
							optionLabel="label"
							optionValue="value"
							className="w-full"
						/>
					</div>
					<div className="w-full lg:w-52">
						<label htmlFor="admin-spends-method" className="mb-1 block text-xs text-zinc-500">
							Solde débité
						</label>
						<Dropdown
							id="admin-spends-method"
							value={method}
							options={METHOD_OPTIONS}
							onChange={(e) => {
								setMethod(e.value as CreditSpendMethod | null);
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
				<table className="w-full min-w-[44rem] border-collapse text-left text-sm">
					<thead>
						<tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-400">
							<th className="px-4 py-3 font-semibold">Date</th>
							<th className="px-3 py-3 font-semibold">Client</th>
							<th className="px-3 py-3 font-semibold">Achat</th>
							<th className="px-3 py-3 font-semibold">Détail</th>
							<th className="px-3 py-3 font-semibold">Crédits</th>
						</tr>
					</thead>
					<tbody>
						{listQuery.isLoading ? (
							<tr>
								<td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
									Chargement…
								</td>
							</tr>
						) : (listQuery.data?.items.length ?? 0) === 0 ? (
							<tr>
								<td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
									Aucun achat en crédits.
								</td>
							</tr>
						) : (
							listQuery.data?.items.map((row) => (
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
											<span className="text-zinc-500">Compte supprimé</span>
										)}
									</td>
									<td className="px-3 py-3 text-zinc-800 dark:text-zinc-200">
										{KIND_LABELS[row.kind]}
									</td>
									<td className="px-3 py-3 text-zinc-600 dark:text-zinc-400">
										{row.kind === "TEMPLATE_UNLOCK" ? row.label : "—"}
									</td>
									<td className="px-3 py-3 whitespace-nowrap text-zinc-800 dark:text-zinc-200">
										{row.creditsSpent}
										<span className="block text-xs text-zinc-500">{METHOD_LABELS[row.method]}</span>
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
