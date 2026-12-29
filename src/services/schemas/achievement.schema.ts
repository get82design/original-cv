import z from "zod";
import { achievementContentSchema } from "./cvTemplate.schema";

/** Un champ de saisie renvoie du texte : « 2024 » → 2024, champ vidé → pas d’année. */
export function parseYearInput(value: number | null | undefined): number | null | undefined {
	const raw: unknown = value;
	if (typeof raw !== "string") return value;
	const text = raw.trim();
	// Texte non numérique : NaN, donc refusé par z.number()
	return text === "" ? undefined : Number(text);
}

export const createAchievementSchema = z.object({
	title: z.string().min(1),
	description: z.string().optional(),
	year: z.preprocess(parseYearInput, z.number().int().optional()).optional(),
	technology: z.string().optional(),
	order: z.number().min(1),
	settings: achievementContentSchema.optional(),
});

export const updateAchievementSchema = createAchievementSchema.partial();
export type CreateAchievementInput = z.infer<typeof createAchievementSchema>;
export type UpdateAchievementInput = z.infer<typeof updateAchievementSchema>;
