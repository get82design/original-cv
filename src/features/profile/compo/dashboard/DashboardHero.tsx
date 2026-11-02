import Link from "next/link";
import { Button } from "primereact/button";
import { ProgressBar } from "primereact/progressbar";
import type { ReactNode } from "react";
import { AppCard } from "@/components/card/AppCard";
import { PROFILE_INFORMATIONS_PATH } from "../../profileRoutes";
import type { DashboardSummary } from "./dashboardTypes";

const Tile = ({
	label,
	value,
	children,
}: {
	label: string;
	value: string;
	children?: ReactNode;
}) => (
	<div className="flex flex-col gap-1 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
		<span className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
			{label}
		</span>
		<span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{value}</span>
		{children}
	</div>
);

type DashboardHeroProps = {
	summary: DashboardSummary | undefined;
	onBuyCredits: () => void;
};

/** Accueil du dashboard : salutation, accès au profil et chiffres clés du compte. */
export const DashboardHero = ({ summary, onBuyCredits }: DashboardHeroProps) => {
	const percent = summary?.profile.completeness?.percent ?? 0;
	const dash = "–";
	const outOfOriginals = summary?.credits.paid === 0;

	return (
		<AppCard className="flex flex-col gap-4">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<h2 className="m-0 text-xl font-bold md:text-2xl">
					{summary?.firstName ? `Bonjour ${summary.firstName}` : "Bonjour"}
				</h2>
				<Link href={PROFILE_INFORMATIONS_PATH}>
					<Button
						type="button"
						icon="pi pi-user-edit"
						label="Modifier mon profil"
						outlined
						className="w-full sm:w-auto"
					/>
				</Link>
			</div>
			<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
				<Tile label="Originals (sans logo)" value={summary ? String(summary.credits.paid) : dash}>
					<Button
						type="button"
						label="Acheter"
						size="small"
						text={!outOfOriginals}
						className={outOfOriginals ? "self-start" : "self-start !p-0"}
						onClick={onBuyCredits}
					/>
				</Tile>
				<Tile label="Minis (avec logo)" value={summary ? String(summary.credits.free) : dash} />
				<Tile
					label="Emplacements CV"
					value={summary ? `${summary.cvQuota.used}/${summary.cvQuota.limit}` : dash}
				/>
				<Tile label="Profil" value={summary?.profile.exists ? `${percent} %` : dash}>
					{summary?.profile.exists && (
						<ProgressBar value={percent} showValue={false} style={{ height: "6px" }} />
					)}
				</Tile>
			</div>
		</AppCard>
	);
};
