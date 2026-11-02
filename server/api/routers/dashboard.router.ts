import { dashboardService } from "../../../src/services/user/dashboardService";
import { protectedProcedure, router } from "../trpc";

export const dashboardRouter = router({
	/** Soldes, avancement du profil, prochaine action et activité récente de l'utilisateur connecté. */
	summary: protectedProcedure.query(({ ctx }) => dashboardService.getSummary(ctx.session.user.id)),
});
