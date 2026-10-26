import type { CvFormValues } from "@/services/schemas/cvSave.schema";
import { templateStructureSchema } from "@/services/schemas/cvTemplate.schema";

type Datas = NonNullable<CvFormValues["datas"]>;

/** Type de module du template → clé de `datas` (seules les sections avec réglages par item). */
const DATAS_KEY_BY_MODULE_TYPE: Record<string, keyof Datas> = {
	experience: "experience",
	education: "education",
	formation: "formation",
	certification: "certification",
	prize: "prize",
	expertise: "expertise",
	language: "language",
	passion: "passion",
	strength: "strength",
	stat: "stat",
	achievement: "achievement",
	publication: "publication",
	volunteering: "volunteering",
	project: "project",
	socialMedia: "socialMedia",
	skill: "skillGroup",
	competence: "competenceGroup",
	tag: "tagGroup",
};

type ListSection = { content?: { content?: { settings?: unknown } }[] };

/**
 * Donne à chaque item les tailles, couleurs et affichages du template (réglages `content`
 * de son module), comme l’éditeur le fait pour un item ajouté à la main.
 * Sans cela, les items gardent les réglages neutres d’un item neuf : tout en couleur
 * principale et à la même taille.
 *
 * Les sections absentes du template gardent leurs réglages par défaut (elles ne sont pas affichées).
 */
export function applyTemplateItemSettings(
	form: CvFormValues,
	template: { structure: unknown },
): CvFormValues {
	if (!form.datas) return form;
	const { modules } = templateStructureSchema.parse(template.structure);

	const datas: Record<string, unknown> = { ...form.datas };
	for (const mod of modules) {
		const key = DATAS_KEY_BY_MODULE_TYPE[mod.type];
		if (!key) continue;
		const section = datas[key] as ListSection | undefined;
		const moduleContent = (mod.settings as { content?: unknown } | undefined)?.content;
		if (!section?.content || !moduleContent) continue;

		datas[key] = {
			...section,
			content: section.content.map((item) => ({
				...item,
				content: {
					...item.content,
					settings: {
						...(moduleContent as object),
						// Une expérience sans description n’en affiche pas.
						...(mod.type === "experience" ? { withDescription: false } : {}),
					},
				},
			})),
		};
	}

	return { ...form, datas: datas as Datas };
}
