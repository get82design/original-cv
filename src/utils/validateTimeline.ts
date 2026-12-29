import type { CvTimelineStatus } from "../../generated/prisma/enums";
import { ValidationError } from "../services/errors";

/**
 * « Terminé » sans date de fin ne veut rien dire et n’est jamais saisi par l’utilisateur
 * (valeur par défaut du profil) : on l’ignore au lieu de bloquer l’enregistrement.
 */
export function normalizeTimelineStatus(
	end?: Date | null,
	status?: CvTimelineStatus | null,
): CvTimelineStatus | null {
	if (status === "COMPLETED" && !end) return null;
	return status ?? null;
}

export function validateTimeline(start: Date, end?: Date | null, status?: CvTimelineStatus | null) {
	if (end && start > end) {
		throw new ValidationError("INVALID_TIMELINE", "Start date cannot be after end date.");
	}

	if (status && !end) {
		throw new ValidationError("INVALID_TIMELINE", "Completed status requires an end date.");
	}
}
