import Link from "next/link";
import { AppCard } from "@/components/card/AppCard";
import { TitleAppTwo } from "@/components/title/TitleAppTwo";
import { formatActivityDate } from "../../dashboardView";
import type { DashboardActivityItem } from "./dashboardTypes";

const ICON_BY_TYPE: Record<DashboardActivityItem["type"], string> = {
	DOWNLOAD: "pi-file-pdf",
	AI: "pi-sparkles",
	PURCHASE: "pi-shopping-cart",
};

/** Fil unique des dernières actions (PDF, IA, achats). */
export const DashboardActivity = ({ activity }: { activity: DashboardActivityItem[] }) => (
	<AppCard className="flex flex-col gap-3">
		<TitleAppTwo firstPart="Activité" secondPart="récente" size="text-2xl" withSpace />
		{activity.length === 0 ? (
			<p className="m-0 text-sm text-zinc-600 dark:text-zinc-300">
				Rien pour l'instant : vos téléchargements, analyses IA et achats apparaîtront ici.
			</p>
		) : (
			<ul className="m-0 flex list-none flex-col gap-2 p-0">
				{activity.map((item) => (
					<li key={item.id} className="flex items-center gap-3 text-sm">
						<i className={`pi ${ICON_BY_TYPE[item.type]} text-primary`} aria-hidden="true" />
						<div className="min-w-0 flex-1">
							<p className="m-0 truncate font-medium">{item.label}</p>
							{item.cvTitle && (
								<p className="m-0 truncate text-xs text-zinc-500 dark:text-zinc-400">
									{item.cvId ? (
										<Link href={`/cv/${item.cvId}`} className="hover:underline">
											{item.cvTitle}
										</Link>
									) : (
										item.cvTitle
									)}
								</p>
							)}
						</div>
						<span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
							{formatActivityDate(item.at)}
						</span>
					</li>
				))}
			</ul>
		)}
	</AppCard>
);
