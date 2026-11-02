import Link from "next/link";
import { Button } from "primereact/button";
import { AppCard } from "@/components/card/AppCard";
import { TitleAppTwo } from "@/components/title/TitleAppTwo";
import { nextActionView } from "../../dashboardView";
import type { DashboardSummary } from "./dashboardTypes";

type DashboardNextActionProps = {
	summary: DashboardSummary;
	firstCvId: string | null;
};

/** Une seule suggestion à la fois (friction bienveillante). */
export const DashboardNextAction = ({ summary, firstCvId }: DashboardNextActionProps) => {
	const view = nextActionView(summary.nextAction, {
		percent: summary.profile.completeness?.percent ?? 0,
		missing: summary.profile.completeness?.missing ?? [],
		firstCvId,
	});

	return (
		<AppCard className="flex flex-col gap-3">
			<TitleAppTwo firstPart="Prochaine" secondPart="étape" size="text-2xl" withSpace />
			<div>
				<p className="m-0 font-semibold">{view.title}</p>
				<p className="m-0 mt-1 text-sm text-zinc-600 dark:text-zinc-300">{view.description}</p>
			</div>
			{view.href.startsWith("#") ? (
				<a href={view.href} className="self-start">
					<Button type="button" label={view.label} />
				</a>
			) : (
				<Link href={view.href} className="self-start">
					<Button type="button" label={view.label} />
				</Link>
			)}
		</AppCard>
	);
};
