import { applyTemplateToForm } from "@/features/cv-editor/utils/applyTemplateToForm";
import type { CvSaveInput } from "@/services/schemas/cvSave.schema";
import { cvSaveSchema } from "@/services/schemas/cvSave.schema";
import { applyTemplateItemSettings } from "./applyTemplateItemSettings";
import { buildDemoFormValues } from "./buildDemoFormValues";
import type { DemoProfile } from "./types";

type TemplateArg = Parameters<typeof applyTemplateToForm>[1];

/** Champs d’un template dont le seed a besoin (une ligne `CVTemplate` convient). */
export type DemoCvTemplate = Pick<TemplateArg, "id" | "structure" | "defaultStyles">;

/**
 * Payload de sauvegarde d’un CV exemple : contenu du profil + structure, modules et
 * styles du template (même chemin que l’éditeur quand on change de modèle).
 * Lève une erreur Zod si le résultat n’est pas enregistrable.
 */
export function buildDemoCvInput(profile: DemoProfile, template: DemoCvTemplate): CvSaveInput {
	const base = buildDemoFormValues(profile);
	const form = applyTemplateToForm(base, template as TemplateArg, {
		updateModules: true,
		resetSectionStyles: true,
	});
	return cvSaveSchema.parse(applyTemplateItemSettings(form, template));
}
