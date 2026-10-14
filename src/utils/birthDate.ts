import type { BirthDateDisplay } from "@/services/schemas/enums";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parse « YYYY-MM-DD » en date civile ; null si format ou calendrier invalide. */
export function parseBirthDate(value: string | null | undefined) {
	const m = value ? ISO_DATE.exec(value) : null;
	if (!m) return null;
	const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
	const probe = new Date(Date.UTC(year, month - 1, day));
	if (
		probe.getUTCFullYear() !== year ||
		probe.getUTCMonth() !== month - 1 ||
		probe.getUTCDate() !== day
	) {
		return null;
	}
	return { year, month, day };
}

/** Date du jour au format civil local. */
function today(now: Date) {
	return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

/** Date valide, non future, et âge plausible (≤ 120 ans). */
export function isValidBirthDate(value: string | null | undefined, now = new Date()): boolean {
	const birth = parseBirthDate(value);
	if (!birth) return false;
	const age = computeAge(value, now);
	return age !== null && age >= 0 && age <= 120;
}

/** Âge en années révolues ; null si date invalide ou future. Né un 29/02 : anniversaire le 1er mars les années non bissextiles. */
export function computeAge(value: string | null | undefined, now = new Date()): number | null {
	const birth = parseBirthDate(value);
	if (!birth) return null;
	const t = today(now);
	let age = t.year - birth.year;
	if (t.month < birth.month || (t.month === birth.month && t.day < birth.day)) {
		age -= 1;
	}
	return age >= 0 ? age : null;
}

/** Ligne header : « 34 ans » ou « 12/03/1991 ». Vide si masquée, absente ou invalide. */
export function formatBirthDateLine(
	value: string | null | undefined,
	display: BirthDateDisplay | null | undefined,
	now = new Date(),
): string {
	if (!display || display === "none") return "";
	const birth = parseBirthDate(value);
	if (!birth) return "";
	if (display === "age") {
		const age = computeAge(value, now);
		if (age === null) return "";
		return `${age} ${age > 1 ? "ans" : "an"}`;
	}
	const dd = String(birth.day).padStart(2, "0");
	const mm = String(birth.month).padStart(2, "0");
	return `${dd}/${mm}/${String(birth.year).padStart(4, "0")}`;
}
