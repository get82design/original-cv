import type { AppRouter } from "@server/api/root";
import type { inferRouterOutputs } from "@trpc/server";

export type DashboardSummary = inferRouterOutputs<AppRouter>["dashboard"]["summary"];
export type DashboardActivityItem = DashboardSummary["activity"][number];
