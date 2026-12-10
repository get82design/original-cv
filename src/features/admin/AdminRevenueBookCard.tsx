import { trpc } from "@utils/trpc";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { SelectButton } from "primereact/selectbutton";
import { Toast } from "primereact/toast";
import { useMemo, useRef, useState } from "react";
import { AppCard } from "@/components/card/AppCard";
import {
	type RevenueBookGranularity,
	revenueBookPresets,
} from "@/services/admin/revenueBookPeriod";
import { getClientErrorMessage } from "@/utils/clientError";

const GRANULARITY_OPTIONS: { label: string; value: RevenueBookGranularity }[] = [
	{ label: "Mois", value: "month" },
	{ label: "Trimestre", value: "quarter" },
	{ label: "Année", value: "year" },
];

function formatEuros(cents: number) {
	return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}

function downloadCsv(csv: string, filename: string) {
	const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
}

/**
 * Livre des recettes : chiffre d'affaires d'une période calendaire (heure de Paris)
 * et export CSV pour la déclaration URSSAF / l'archivage.
 */
export function AdminRevenueBookCard() {
	const toast = useRef<Toast>(null);
	const utils = trpc.useUtils();
	const [granularity, setGranularity] = useState<RevenueBookGranularity>("month");
	const presets = useMemo(() => revenueBookPresets(granularity), [granularity]);
	// Par défaut : la dernière période terminée (mois précédent, trimestre précédent…).
	const [presetIndex, setPresetIndex] = useState(1);
	const preset = presets[Math.min(presetIndex, presets.length - 1)] ?? presets[0];
	const [downloading, setDownloading] = useState(false);

	const range = preset ? { from: preset.from, to: preset.to } : null;
	const summary = trpc.admin.exportRevenueBook.useQuery(range ?? { from: "", to: "" }, {
		enabled: range != null,
	});
	const totals = summary.data?.totals;

	async function handleDownload() {
		if (!range) return;
		setDownloading(true);
		try {
			const data = await utils.admin.exportRevenueBook.fetch(range);
			downloadCsv(data.csv, data.filename);
		} catch (error) {
			toast.current?.show({
				severity: "error",
				summary: "Export impossible",
				detail: getClientErrorMessage(error),
			});
		} finally {
			setDownloading(false);
		}
	}

	return (
		<AppCard className="mb-6">
			<Toast ref={toast} />
			<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
				<div>
					<h3 className="m-0 text-base font-semibold text-zinc-800 dark:text-zinc-100">
						Livre des recettes
					</h3>
					<p className="m-0 mt-1 max-w-xl text-xs text-zinc-500 dark:text-zinc-400">
						Encaissements à la date du paiement, remboursements en négatif à leur date. Montants
						bruts, frais Stripe non déduits : le total est le chiffre d'affaires à déclarer.
					</p>
				</div>
				<div className="flex flex-col gap-2 sm:flex-row sm:items-end">
					<SelectButton
						value={granularity}
						onChange={(e) => {
							if (e.value == null) return;
							setGranularity(e.value as RevenueBookGranularity);
							setPresetIndex(1);
						}}
						options={GRANULARITY_OPTIONS}
						optionLabel="label"
						optionValue="value"
						allowEmpty={false}
					/>
					<Dropdown
						aria-label="Période"
						value={presetIndex}
						options={presets.map((p, i) => ({ label: p.label, value: i }))}
						onChange={(e) => setPresetIndex(e.value as number)}
						optionLabel="label"
						optionValue="value"
						className="w-full sm:w-48"
					/>
					<Button
						type="button"
						icon="pi pi-download"
						label="Exporter (CSV)"
						loading={downloading}
						disabled={!range}
						onClick={() => void handleDownload()}
					/>
				</div>
			</div>

			<div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
				<Stat
					label={`Encaissements${totals ? ` (${totals.paymentsCount})` : ""}`}
					value={totals ? formatEuros(totals.paymentsCents) : null}
					loading={summary.isLoading}
				/>
				<Stat
					label={`Remboursements${totals ? ` (${totals.refundsCount})` : ""}`}
					value={totals ? formatEuros(-totals.refundsCents) : null}
					loading={summary.isLoading}
				/>
				<Stat
					label="Chiffre d'affaires à déclarer"
					value={totals ? formatEuros(totals.netCents) : null}
					loading={summary.isLoading}
					strong
				/>
			</div>
		</AppCard>
	);
}

function Stat(props: { label: string; value: string | null; loading: boolean; strong?: boolean }) {
	return (
		<div className="rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-700">
			<p className="m-0 text-xs text-zinc-500 dark:text-zinc-400">{props.label}</p>
			<p
				className={`m-0 mt-1 text-lg ${props.strong ? "font-bold" : "font-semibold"} text-zinc-800 dark:text-zinc-100`}
			>
				{props.loading ? "…" : (props.value ?? "—")}
			</p>
		</div>
	);
}
