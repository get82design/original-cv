import { v4 as uuid } from "uuid";
import {
	templateStructureSchema,
	type TemplateModule,
} from "../../../../services/schemas/cvTemplate.schema";
import type { CvFormValues } from "../../../../services/schemas/cvSave.schema";
import type { CvImportDraft } from "../../../../services/schemas/cvImportDraft.schema";
import { LevelSchema, type Level } from "../../../../services/schemas/enums";
import { formatPeriodeCv, formatYearCv } from "../../../../utils/date";
import { compactActiveOrders, nextActiveOrderInColumn } from "../../../../utils/moduleOrder";
import type { TemplateCv } from "../../../../../utils/trpc.types";

function getModule<T extends TemplateModule["type"]>(
	modules: TemplateModule[],
	type: T,
): Extract<TemplateModule, { type: T }> | undefined {
	return modules.find((m): m is Extract<TemplateModule, { type: T }> => m.type === type);
}

/** YYYY | YYYY-MM | YYYY-MM-DD → Date (1er du mois / 1er janv. si partiel). */
export function parseImportDate(value?: string | null): Date | undefined {
	if (!value?.trim()) return undefined;
	const v = value.trim();
	if (/^\d{4}$/.test(v)) return new Date(`${v}-01-01T12:00:00`);
	if (/^\d{4}-\d{2}$/.test(v)) return new Date(`${v}-01T12:00:00`);
	if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T12:00:00`);
	return undefined;
}

/**
 * Dates enregistrées et texte affiché. Le début est obligatoire en base : à défaut on prend la fin
 * (un début « aujourd’hui » serait après la fin et bloquerait l’enregistrement), sinon aujourd’hui,
 * sans rien afficher.
 */
function importPeriod(item: {
	start?: string | null | undefined;
	end?: string | null | undefined;
}) {
	const start = parseImportDate(item.start);
	const end = parseImportDate(item.end);
	return {
		start: start ?? end ?? new Date(),
		end: end ?? null,
		periode: formatPeriodeCv(start ?? end, end),
		year: formatYearCv(start, end),
	};
}

const SKILL_MODULE_TYPES = ["skill", "tag", "competence"] as const;
type SkillModuleType = (typeof SKILL_MODULE_TYPES)[number];

/** Section qui reçoit les compétences : celle que le modèle affiche, sinon la première disponible. */
export function pickSkillModule(
	modules: { type: string; isActive?: boolean | undefined }[],
): SkillModuleType | undefined {
	const available = SKILL_MODULE_TYPES.filter((type) => modules.some((m) => m.type === type));
	return (
		available.find((type) => modules.some((m) => m.type === type && m.isActive)) ?? available[0]
	);
}

function toLevel(raw?: string | null): Level {
	const parsed = LevelSchema.safeParse(raw);
	return parsed.success ? parsed.data : "Intermédiaire";
}

/**
 * Mappe un draft d’import Gemini vers datas CV (même forme que mapProfileToCvDatas).
 * Respecte les modules présents dans le template.
 */
export function mapImportDraftToCvDatas(
	draft: CvImportDraft,
	model: TemplateCv,
): Partial<CvFormValues["datas"]> {
	const { modules, header } = templateStructureSchema.parse(model.structure);

	const exp = getModule(modules, "experience");
	const edu = getModule(modules, "education");
	const language = getModule(modules, "language");
	const description = getModule(modules, "description");
	const certification = getModule(modules, "certification");
	const socialMedia = getModule(modules, "socialMedia");
	const formation = getModule(modules, "formation");
	const skill = getModule(modules, "skill");
	const competence = getModule(modules, "competence");
	const tag = getModule(modules, "tag");
	const skillTarget = draft.skills.length > 0 ? pickSkillModule(modules) : undefined;

	const firstName = draft.identity?.firstName?.trim() || "";
	const lastName = draft.identity?.lastName?.trim() || "";
	const fullName = [firstName, lastName].filter(Boolean).join(" ");

	return {
		header: {
			prenom: firstName,
			nom: lastName,
			title: fullName || draft.identity?.title || "CV",
			subtitle: draft.identity?.title ?? "",
			phone: draft.identity?.phone ?? "",
			email: draft.identity?.email ?? "",
			location: draft.identity?.location ?? "",
			portfolio: "",
			drivingLicenses: [],
			hasVehicle: false,
			birthDate: null,
			birthDateDisplay: "none",
			settings: header.settings,
		},
		...(exp
			? {
					experience: {
						title: exp.title,
						settings: { title: exp.settings.title },
						content: draft.experiences.map((e, order) => {
							const { start, end, periode } = importPeriod(e);
							return {
								clientKey: `import-exp-${uuid()}`,
								order: order + 1,
								content: {
									title: e.title,
									company: e.company ?? "",
									start,
									end,
									periode,
									description: e.description ?? undefined,
									location: e.location ?? undefined,
									missions: e.missions.map((m, mo) => ({
										clientKey: `import-mission-${uuid()}`,
										order: mo + 1,
										content: { content: m.content },
									})),
									settings: exp.settings.content,
								},
							};
						}),
					},
				}
			: {}),
		...(edu
			? {
					education: {
						title: edu.title,
						settings: { title: edu.settings.title },
						content: draft.educations.map((e, order) => {
							const { start, end, year } = importPeriod(e);
							return {
								clientKey: `import-edu-${uuid()}`,
								order: order + 1,
								content: {
									title: e.title,
									school: e.school?.trim() || "—",
									degree: e.degree ?? "",
									start,
									end,
									year,
									obtained: null,
									city: e.city ?? undefined,
									settings: edu.settings.content,
								},
							};
						}),
					},
				}
			: {}),
		...(formation
			? {
					formation: {
						title: formation.title,
						settings: { title: formation.settings.title },
						content: draft.formations.map((f, order) => {
							// Une seule date lue : la formation tient dans ce mois, elle n’est pas « en cours ».
							const { start, end, periode } = importPeriod({
								start: f.start,
								end: f.end || f.start,
							});
							return {
								clientKey: `import-formation-${uuid()}`,
								order: order + 1,
								content: {
									title: f.title,
									organismeFormation: f.organismeFormation ?? "",
									status: null,
									start,
									end: end ?? undefined,
									periode,
									settings: formation.settings.content,
								},
							};
						}),
					},
				}
			: {}),
		...(language
			? {
					language: {
						title: language.title,
						settings: { title: language.settings.title },
						content: draft.languages.map((l, order) => ({
							clientKey: `import-lang-${uuid()}`,
							order: order + 1,
							content: {
								name: l.name,
								level: toLevel(typeof l.level === "string" ? l.level : null),
								settings: language.settings.content,
							},
						})),
					},
				}
			: {}),
		...(tag && skillTarget === "tag"
			? {
					tagGroup: {
						title: tag.title,
						settings: { title: tag.settings.title },
						content: [
							{
								clientKey: `import-tag-group-${uuid()}`,
								order: 1,
								content: {
									title: "Compétences",
									tags: draft.skills.map((name, order) => ({
										clientKey: `import-tag-${uuid()}`,
										order: order + 1,
										content: { name },
									})),
									// Le titre de la section suffit : pas de « Compétences » en double.
									settings: { ...tag.settings.content, withGroupTitle: false },
								},
							},
						],
					},
				}
			: {}),
		...(competence && skillTarget === "competence"
			? {
					competenceGroup: {
						title: competence.title,
						settings: { title: competence.settings.title },
						content: [
							{
								clientKey: `import-competence-group-${uuid()}`,
								order: 1,
								content: {
									title: "Compétences",
									competences: draft.skills.map((name, order) => ({
										clientKey: `import-competence-${uuid()}`,
										order: order + 1,
										content: { name },
									})),
									settings: { ...competence.settings.content, withGroupTitle: false },
								},
							},
						],
					},
				}
			: {}),
		...(skill && skillTarget === "skill"
			? {
					skillGroup: {
						title: skill.title,
						settings: { title: skill.settings.title },
						content: [
							{
								clientKey: `import-skill-group-${uuid()}`,
								order: 1,
								content: {
									title: "Compétences",
									skills: draft.skills.map((name, order) => ({
										clientKey: `import-skill-${uuid()}`,
										order: order + 1,
										content: {
											name,
											level: "Intermédiaire" as Level,
										},
									})),
									settings: skill.settings.content,
								},
							},
						],
					},
				}
			: {}),
		...(certification
			? {
					certification: {
						title: certification.title,
						settings: { title: certification.settings.title },
						content: draft.certifications.map((c, order) => ({
							clientKey: `import-cert-${uuid()}`,
							order: order + 1,
							content: {
								title: c.title,
								organismeCertification: c.organismeCertification ?? "",
								settings: certification.settings.content,
							},
						})),
					},
				}
			: {}),
		...(socialMedia
			? {
					socialMedia: {
						title: socialMedia.title,
						settings: { title: socialMedia.settings.title },
						content: draft.socialMedias.map((s, order) => ({
							clientKey: `import-social-${uuid()}`,
							order: order + 1,
							content: {
								socialNetwork: s.network ?? s.url ?? undefined,
								username: s.username ?? s.url ?? "",
								icon: "",
								settings: socialMedia.settings.content,
							},
						})),
					},
				}
			: {}),
		...(description
			? {
					description: {
						title: description.title,
						settings: {
							title: description.settings.title,
							content: description.settings.content.description,
						},
						content: {
							description: draft.description ?? "",
						},
					},
				}
			: {}),
	};
}

/** Modèle sans section de compétences visible : on l’affiche, comme le ferait « Sections ». */
function showSkillModule(modules: CvFormValues["modules"]): CvFormValues["modules"] {
	const type = pickSkillModule(modules ?? []);
	const target = modules?.find((m) => m.type === type);
	if (!modules || !target || target.isActive) return modules;
	const list = modules as TemplateModule[];
	const order = nextActiveOrderInColumn(list, target.column ?? 0);
	return compactActiveOrders(
		list.map((m) => (m.type === type ? { ...m, isActive: true, order } : m)),
	) as CvFormValues["modules"];
}

/** Applique le draft sur un CvFormValues existant (template déjà posé). */
export function applyImportDraftToForm(
	current: CvFormValues,
	draft: CvImportDraft,
	model: TemplateCv,
): CvFormValues {
	const next = structuredClone(current);
	const firstName = draft.identity?.firstName?.trim() || "";
	const lastName = draft.identity?.lastName?.trim() || "";
	const fullName = [firstName, lastName].filter(Boolean).join(" ");
	if (fullName) {
		next.title = `CV - ${fullName}`;
	}
	next.datas = {
		...next.datas,
		...mapImportDraftToCvDatas(draft, model),
	};
	if (draft.skills.length > 0) next.modules = showSkillModule(next.modules);
	return next;
}
