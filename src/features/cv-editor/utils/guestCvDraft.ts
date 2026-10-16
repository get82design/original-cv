import type { CvFormValues } from "@/services/schemas/cvSave.schema";

const KEY = "original-cv:guest-draft";

/** Photo gardée seulement si c'est une data URL déjà compressée (upload) de taille raisonnable. */
const GUEST_PHOTO_MAX_CHARS = 400_000;

export function saveGuestCvDraft(cv: CvFormValues) {
	const { photo, ...rest } = cv;
	const keepPhoto =
		typeof photo === "string" && photo.startsWith("data:") && photo.length <= GUEST_PHOTO_MAX_CHARS;
	try {
		localStorage.setItem(
			KEY,
			JSON.stringify({ ...rest, ...(keepPhoto ? { photo } : {}), cvId: undefined }),
		);
	} catch {
		/* quota */
	}
}

export function loadGuestCvDraft(): CvFormValues | null {
	if (typeof window === "undefined") return null;
	const raw = localStorage.getItem(KEY);
	if (!raw) return null;
	try {
		return JSON.parse(raw) as CvFormValues;
	} catch {
		return null;
	}
}

export function hasGuestCvDraft() {
	if (typeof window === "undefined") return false;
	return localStorage.getItem(KEY) != null;
}

export function clearGuestCvDraft() {
	localStorage.removeItem(KEY);
}
