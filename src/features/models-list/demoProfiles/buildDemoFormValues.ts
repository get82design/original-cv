import type { CvFormValues } from "@/services/schemas/cvSave.schema";
import { defaultTokens } from "../../../../prisma/seedDatas/themeTokens";
import { createInitAchievement } from "../../cv-editor/component/template/components/achievement/initAchievement";
import { createInitCertification } from "../../cv-editor/component/template/components/certification/initCertification";
import { createInitCompetence } from "../../cv-editor/component/template/components/competence/initCompetence";
import { createInitEducation } from "../../cv-editor/component/template/components/education/initEducation";
import { createInitExperience } from "../../cv-editor/component/template/components/experience/initExperience";
import { createInitExpertise } from "../../cv-editor/component/template/components/expertise/initExpertise";
import { createInitFormation } from "../../cv-editor/component/template/components/formation/initFormation";
import { createInitLanguage } from "../../cv-editor/component/template/components/language/initLanguage";
import { createInitPassion } from "../../cv-editor/component/template/components/passion/initPassion";
import { createInitPrize } from "../../cv-editor/component/template/components/prize/initPrize";
import { createInitProject } from "../../cv-editor/component/template/components/project/initProject";
import { createInitPublication } from "../../cv-editor/component/template/components/publication/initPublication";
import { createInitSkill } from "../../cv-editor/component/template/components/skill/initSkill";
import { createInitSocialMedia } from "../../cv-editor/component/template/components/social-media/initSocialMedia";
import { createInitStat } from "../../cv-editor/component/template/components/stat/initStat";
import { createInitStrength } from "../../cv-editor/component/template/components/strength/initStrength";
import { createInitTag } from "../../cv-editor/component/template/components/tag/initTag";
import { createInitVolunteering } from "../../cv-editor/component/template/components/volunteering/initVolunteering";
import type { DemoMonth, DemoProfile } from "./types";

type Datas = NonNullable<CvFormValues["datas"]>;

/** `AAAA-MM` → 1er du mois (UTC, pour éviter les décalages de fuseau). */
export function demoMonthToDate(month: DemoMonth): Date {
	if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
		throw new Error(`Mois invalide « ${month} » (attendu AAAA-MM)`);
	}
	return new Date(`${month}-01T00:00:00.000Z`);
}

/** Item de liste : clientKey stable + order à partir de 1. */
function item<T>(prefix: string, index: number, content: T) {
	return { clientKey: `${prefix}-${index + 1}`, order: index + 1, content };
}

function missions(prefix: string, list: string[]) {
	return list.map((content, i) => item(prefix, i, { content }));
}

const sectionSettings = { title: defaultTokens.sectionTitle };

/**
 * Transforme un `DemoProfile` en `datas` de formulaire CV (galerie, aperçus, seed).
 * Les réglages par item sont ceux qu’un item neuf reçoit dans l’éditeur (`createInitX`) :
 * sans eux, les composants n’affichent rien (`withTitle`, etc.).
 * Les modules restent vides : `switchTemplate` les remplit depuis le template choisi.
 */
export function buildDemoDatas(profile: DemoProfile): Datas {
	const p = profile;
	const key = p.id;

	return {
		header: {
			title: `${p.header.prenom} ${p.header.nom}`,
			subtitle: p.header.subtitle,
			prenom: p.header.prenom,
			nom: p.header.nom,
			email: p.header.email,
			phone: p.header.phone,
			location: p.header.location,
		},
		description: {
			content: { description: p.description },
			settings: { title: defaultTokens.sectionTitle, content: defaultTokens.body },
		},
		philosophy: {
			content: { citation: p.philosophy.citation, author: p.philosophy.author },
			settings: {
				title: defaultTokens.sectionTitle,
				content: {
					citation: defaultTokens.body,
					author: defaultTokens.meta,
					withAuthor: Boolean(p.philosophy.author),
				},
			},
		},
		experience: {
			content: p.experience.map((e, i) =>
				item(`${key}-exp`, i, {
					title: e.title,
					company: e.company,
					location: e.location,
					description: "",
					start: demoMonthToDate(e.start),
					end: e.end ? demoMonthToDate(e.end) : null,
					missions: missions(`${key}-exp-${i + 1}-m`, e.missions),
					settings: { ...createInitExperience().content.settings!, withDescription: false },
				}),
			),
			settings: sectionSettings,
		},
		education: {
			content: p.education.map((e, i) =>
				item(`${key}-edu`, i, {
					title: e.title,
					school: e.school,
					degree: e.degree,
					city: e.city,
					start: demoMonthToDate(e.start),
					end: e.end ? demoMonthToDate(e.end) : null,
					settings: createInitEducation().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		formation: {
			content: p.formation.map((f, i) =>
				item(`${key}-form`, i, {
					title: f.title,
					organismeFormation: f.organismeFormation,
					start: demoMonthToDate(f.start),
					end: f.end ? demoMonthToDate(f.end) : null,
					status: "COMPLETED" as const,
					settings: createInitFormation().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		certification: {
			content: p.certification.map((c, i) =>
				item(`${key}-cert`, i, {
					title: c.title,
					organismeCertification: c.organismeCertification,
					settings: createInitCertification().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		prize: {
			content: p.prize.map((x, i) =>
				item(`${key}-prize`, i, {
					title: x.title,
					domaine: x.domaine,
					icon: x.icon ?? "PiMedal",
					settings: createInitPrize().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		expertise: {
			content: p.expertise.map((x, i) =>
				item(`${key}-expertise`, i, {
					title: x.title,
					level: x.level,
					settings: createInitExpertise().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		language: {
			content: p.language.map((x, i) =>
				item(`${key}-lang`, i, {
					name: x.name,
					level: x.level,
					settings: createInitLanguage().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		passion: {
			content: p.passion.map((x, i) =>
				item(`${key}-passion`, i, {
					title: x.title,
					icon: x.icon,
					settings: createInitPassion().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		strength: {
			content: p.strength.map((x, i) =>
				item(`${key}-strength`, i, {
					title: x.title,
					description: x.description,
					icon: x.icon,
					settings: createInitStrength().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		stat: {
			content: p.stat.map((x, i) =>
				item(`${key}-stat`, i, {
					value: x.value,
					label: x.label,
					settings: createInitStat().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		achievement: {
			content: p.achievement.map((x, i) =>
				item(`${key}-achievement`, i, {
					title: x.title,
					description: x.description,
					year: x.year,
					technology: x.technology,
					settings: createInitAchievement().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		publication: {
			content: p.publication.map((x, i) =>
				item(`${key}-publication`, i, {
					title: x.title,
					journalName: x.journalName,
					description: x.description,
					start: demoMonthToDate(x.start),
					end: null,
					url: x.url,
					settings: createInitPublication().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		volunteering: {
			content: p.volunteering.map((x, i) =>
				item(`${key}-volunteering`, i, {
					title: x.title,
					organisation: x.organisation,
					location: x.location,
					start: demoMonthToDate(x.start),
					end: x.end ? demoMonthToDate(x.end) : null,
					missions: missions(`${key}-volunteering-${i + 1}-m`, x.missions),
					settings: createInitVolunteering().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		project: {
			content: p.project.map((x, i) =>
				item(`${key}-project`, i, {
					title: x.title,
					description: x.description,
					result: x.result,
					location: x.location,
					technology: x.technology ?? "",
					start: demoMonthToDate(x.start),
					end: x.end ? demoMonthToDate(x.end) : null,
					status: "COMPLETED" as const,
					missions: missions(`${key}-project-${i + 1}-m`, x.missions),
					settings: createInitProject().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		socialMedia: {
			content: p.socialMedia.map((x, i) =>
				item(`${key}-social`, i, {
					socialNetwork: x.socialNetwork,
					username: x.username,
					icon: x.icon,
					settings: createInitSocialMedia().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		competenceGroup: {
			content: p.competenceGroups.map((g, gi) =>
				item(`${key}-cg`, gi, {
					title: g.title,
					competences: g.items.map((name, i) => item(`${key}-cg-${gi + 1}-c`, i, { name })),
					settings: createInitCompetence().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		skillGroup: {
			content: p.skillGroups.map((g, gi) =>
				item(`${key}-sg`, gi, {
					title: g.title,
					skills: g.items.map((s, i) =>
						item(`${key}-sg-${gi + 1}-s`, i, { name: s.name, level: s.level }),
					),
					settings: createInitSkill().content.settings,
				}),
			),
			settings: sectionSettings,
		},
		tagGroup: {
			content: p.tagGroups.map((g, gi) =>
				item(`${key}-tg`, gi, {
					title: g.title,
					tags: g.items.map((name, i) => item(`${key}-tg-${gi + 1}-t`, i, { name })),
					settings: createInitTag().content.settings,
				}),
			),
			settings: sectionSettings,
		},
	};
}

export function buildDemoFormValues(profile: DemoProfile): CvFormValues {
	return {
		templateId: "",
		title: `CV - ${profile.header.prenom} ${profile.header.nom}`,
		photo: profile.photo,
		layoutGeneral: undefined,
		modules: [],
		datas: buildDemoDatas(profile),
	};
}
