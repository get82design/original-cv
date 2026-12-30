import z from "zod";
import { DECOR_SHAPE_KEYS } from "./decorShapes";

const baseModuleSchema = z.object({
	column: z.number().int().min(0).default(0),
	order: z.number().min(1),
	isActive: z.boolean(),
	title: z.string().min(1),
});

const sizeSelectSchema = z.enum(["xs", "sm", "md", "lg", "xl"]);
const weightSelectSchema = z.enum(["xs", "sm", "md", "lg", "xl"]);
const colorSelectSchema = z.enum(["primaryColor", "gray", "black", "white"]);
export type ColorSelect = z.infer<typeof colorSelectSchema>;
const textAlignSchema = z.enum(["left", "center", "right", "justify"]);

export const levelDisplaySchema = z.enum(["stars", "dots", "bars", "progress"]);
export const tagDisplaySchema = z.enum(["tag", "border", "none", "hashtag"]);

export const baseSettingsSchema = z.object({
	sizeModel: z.string().min(1),
	weightModel: z.number().min(1),
	colorSelect: colorSelectSchema,
	sizeSelect: sizeSelectSchema,
	weightSelect: weightSelectSchema,
	withPrimaryColor: z.boolean(),
	textAlign: textAlignSchema.optional(),
});

// --- modules discriminés ---
const descriptionContentSchema = z.object({
	description: baseSettingsSchema,
});

const descriptionModuleSchema = baseModuleSchema.extend({
	type: z.literal("description"),
	settings: z.object({
		title: baseSettingsSchema,
		content: descriptionContentSchema,
	}),
});

export const philosophyContentSchema = z
	.object({
		citation: baseSettingsSchema,
		author: baseSettingsSchema,
	})
	.extend({
		withAuthor: z.boolean().default(true),
	});

const philosophyModuleSchema = baseModuleSchema.extend({
	type: z.literal("philosophy"),
	settings: z.object({
		title: baseSettingsSchema,
		content: philosophyContentSchema,
	}),
});

/**
 * La date de début est obligatoire en base : `true` quand l’utilisateur n’a pas donné de période
 * (ou d’année), pour laisser le champ vide au lieu d’afficher la date de création de l’élément.
 */
const withoutDatesSchema = z.boolean().optional();

export const experienceContentSchema = z
	.object({
		title: baseSettingsSchema,
		company: baseSettingsSchema,
		periode: baseSettingsSchema,
		location: baseSettingsSchema,
		description: baseSettingsSchema,
		missions: baseSettingsSchema,
	})
	.extend({
		withDescription: z.boolean().default(true),
		withListMissions: z.boolean().default(true),
		withLocation: z.boolean().default(true),
		withPeriode: z.boolean().default(true),
		withoutDates: withoutDatesSchema,
		withTitle: z.boolean().default(true),
		withCompany: z.boolean().default(true),
	});

const experienceModuleSchema = baseModuleSchema.extend({
	type: z.literal("experience"),
	settings: z.object({
		title: baseSettingsSchema,
		content: experienceContentSchema,
	}),
});

export const educationContentSchema = z
	.object({
		diplome: baseSettingsSchema,
		etablissement: baseSettingsSchema,
		year: baseSettingsSchema,
		ville: baseSettingsSchema,
	})
	.extend({
		withYear: z.boolean().default(true),
		withoutDates: withoutDatesSchema,
		withVille: z.boolean().default(true),
		withEtablissement: z.boolean().default(true),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(1),
	});

const educationModuleSchema = baseModuleSchema.extend({
	type: z.literal("education"),
	settings: z.object({
		title: baseSettingsSchema,
		content: educationContentSchema,
	}),
});

export const skillContentSchema = z
	.object({
		groupTitle: baseSettingsSchema,
		skills: baseSettingsSchema,
		design: levelDisplaySchema.default("stars"),
	})
	.extend({
		withGroupTitle: z.boolean().default(true),
		groupColumns: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
		itemColumns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(3),
	});

const skillModuleSchema = baseModuleSchema.extend({
	type: z.literal("skill"),
	settings: z.object({
		title: baseSettingsSchema,
		content: skillContentSchema,
	}),
});

export const competenceContentSchema = z
	.object({
		groupTitle: baseSettingsSchema,
		competences: baseSettingsSchema,
	})
	.extend({
		withGroupTitle: z.boolean().default(true),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(1),
	});

const competenceModuleSchema = baseModuleSchema.extend({
	type: z.literal("competence"),
	settings: z.object({
		title: baseSettingsSchema,
		content: competenceContentSchema,
	}),
});

export const tagContentSchema = z
	.object({
		groupTitle: baseSettingsSchema,
		tags: baseSettingsSchema,
	})
	.extend({
		withGroupTitle: z.boolean().default(true),
		design: tagDisplaySchema.default("tag"),
		groupColumns: z.union([z.literal(1), z.literal(2)]).default(1),
	});

const tagModuleSchema = baseModuleSchema.extend({
	type: z.literal("tag"),
	settings: z.object({
		title: baseSettingsSchema,
		content: tagContentSchema,
	}),
});

export const languageContentSchema = z
	.object({
		language: baseSettingsSchema,
	})
	.extend({
		design: levelDisplaySchema.default("stars"),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(3),
	});

const languageModulesSchema = baseModuleSchema.extend({
	type: z.literal("language"),
	settings: z.object({
		title: baseSettingsSchema,
		content: languageContentSchema,
	}),
});

export const projectContentSchema = z
	.object({
		title: baseSettingsSchema,
		description: baseSettingsSchema,
		result: baseSettingsSchema.optional(),
		location: baseSettingsSchema,
		periode: baseSettingsSchema,
		technology: baseSettingsSchema,
		missions: baseSettingsSchema,
	})
	.extend({
		withDescription: z.boolean().default(true),
		withResult: z.boolean().default(true),
		withLocation: z.boolean().default(true),
		withPeriode: z.boolean().default(true),
		withoutDates: withoutDatesSchema,
		withTechnology: z.boolean().default(true),
		withMissions: z.boolean().default(true),
		withTitle: z.boolean().default(true),
	});

const projectModuleSchema = baseModuleSchema.extend({
	type: z.literal("project"),
	settings: z.object({
		title: baseSettingsSchema,
		content: projectContentSchema,
	}),
});

export const socialMediaContentSchema = z
	.object({
		socialNetwork: baseSettingsSchema,
		username: baseSettingsSchema,
	})
	.extend({
		withSocialNetwork: z.boolean().default(true),
		withUsername: z.boolean().default(true),
		withIcon: z.boolean().default(true),
		iconColor: colorSelectSchema.optional(),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(3),
	});

const socialMediaModuleSchema = baseModuleSchema.extend({
	type: z.literal("socialMedia"),
	settings: z.object({
		title: baseSettingsSchema,
		content: socialMediaContentSchema,
	}),
});

export const strengthContentSchema = z
	.object({
		strength: baseSettingsSchema,
		description: baseSettingsSchema,
	})
	.extend({
		withStrength: z.boolean().default(true),
		withIcon: z.boolean().default(true),
		iconColor: colorSelectSchema.optional(),
		withDescription: z.boolean().default(true),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(1),
	});

const strengthModuleSchema = baseModuleSchema.extend({
	type: z.literal("strength"),
	settings: z.object({
		title: baseSettingsSchema,
		content: strengthContentSchema,
	}),
});

export const statContentSchema = z
	.object({
		value: baseSettingsSchema,
		label: baseSettingsSchema,
	})
	.extend({
		withValue: z.boolean().default(true),
		withLabel: z.boolean().default(true),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(3),
		displayMode: z.enum(["grid"]).default("grid"),
	});

const statModuleSchema = baseModuleSchema.extend({
	type: z.literal("stat"),
	settings: z.object({
		title: baseSettingsSchema,
		content: statContentSchema,
	}),
});

export const formationContentSchema = z
	.object({
		title: baseSettingsSchema,
		organismeFormation: baseSettingsSchema,
		periode: baseSettingsSchema,
		status: baseSettingsSchema,
	})
	.extend({
		withTitle: z.boolean().default(true),
		withOrganismeFormation: z.boolean().default(true),
		withPeriode: z.boolean().default(true),
		withoutDates: withoutDatesSchema,
		withStatus: z.boolean().default(true),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(2),
	});

const formationModuleSchema = baseModuleSchema.extend({
	type: z.literal("formation"),
	settings: z.object({
		title: baseSettingsSchema,
		content: formationContentSchema,
	}),
});

export const certificationContentSchema = z
	.object({
		title: baseSettingsSchema,
		organismeCertification: baseSettingsSchema,
	})
	.extend({
		withTitle: z.boolean().default(true),
		withOrganismeCertification: z.boolean().default(true),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(2),
	});

const certificationModuleSchema = baseModuleSchema.extend({
	type: z.literal("certification"),
	settings: z.object({
		title: baseSettingsSchema,
		content: certificationContentSchema,
	}),
});

export const prizeContentSchema = z
	.object({
		title: baseSettingsSchema,
		domaine: baseSettingsSchema,
		icon: z.string().optional(),
	})
	.extend({
		withTitle: z.boolean().default(true),
		withDomain: z.boolean().default(true),
		withIcon: z.boolean().default(true),
		iconColor: colorSelectSchema.optional(),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(3),
	});

const prizeModuleSchema = baseModuleSchema.extend({
	type: z.literal("prize"),
	settings: z.object({
		title: baseSettingsSchema,
		content: prizeContentSchema,
	}),
});

export const passionContentSchema = z
	.object({
		passion: baseSettingsSchema,
	})
	.extend({
		withIcon: z.boolean().default(true),
		iconColor: colorSelectSchema.optional(),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(3),
	});

const passionModuleSchema = baseModuleSchema.extend({
	type: z.literal("passion"),
	settings: z.object({
		title: baseSettingsSchema,
		content: passionContentSchema,
	}),
});

export const expertiseContentSchema = z
	.object({
		title: baseSettingsSchema,
	})
	.extend({
		design: levelDisplaySchema.default("stars"),
		columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(3),
	});

const expertiseModuleSchema = baseModuleSchema.extend({
	type: z.literal("expertise"),
	settings: z.object({
		title: baseSettingsSchema,
		content: expertiseContentSchema,
	}),
});

export const volunteeringContentSchema = z
	.object({
		title: baseSettingsSchema,
		organisation: baseSettingsSchema,
		description: baseSettingsSchema,
		periode: baseSettingsSchema,
		location: baseSettingsSchema,
		missions: baseSettingsSchema,
	})
	.extend({
		withTitle: z.boolean().default(true),
		withOrganisation: z.boolean().default(true),
		withDescription: z.boolean().default(true),
		withPeriode: z.boolean().default(true),
		withoutDates: withoutDatesSchema,
		withLocation: z.boolean().default(true),
		withMissions: z.boolean().default(true),
	});

const volunteeringModuleSchema = baseModuleSchema.extend({
	type: z.literal("volunteering"),
	settings: z.object({
		title: baseSettingsSchema,
		content: volunteeringContentSchema,
	}),
});

export const publicationContentSchema = z
	.object({
		title: baseSettingsSchema,
		periode: baseSettingsSchema,
		journalName: baseSettingsSchema,
		description: baseSettingsSchema,
		url: baseSettingsSchema,
	})
	.extend({
		withTitle: z.boolean().default(true),
		withDescription: z.boolean().default(true),
		withJournalName: z.boolean().default(true),
		withPeriode: z.boolean().default(true),
		withoutDates: withoutDatesSchema,
		withUrl: z.boolean().default(true),
	});

const publicationModuleSchema = baseModuleSchema.extend({
	type: z.literal("publication"),
	settings: z.object({
		title: baseSettingsSchema,
		content: publicationContentSchema,
	}),
});

export const achievementContentSchema = z
	.object({
		title: baseSettingsSchema,
		description: baseSettingsSchema,
		year: baseSettingsSchema,
		technology: baseSettingsSchema,
	})
	.extend({
		withTitle: z.boolean().default(true),
		withDescription: z.boolean().default(true),
		withYear: z.boolean().default(true),
		withTechnology: z.boolean().default(true),
	});

const achievementModuleSchema = baseModuleSchema.extend({
	type: z.literal("achievement"),
	settings: z.object({
		title: baseSettingsSchema,
		content: achievementContentSchema,
	}),
});

// modules du seed encore sans settings détaillés //! à virer après
// const pendingModuleSchema = baseModuleSchema.extend({
// 	type: z.enum(["competence"]),
// 	settings: z
// 		.object({
// 			title: baseSettingsSchema,
// 			content: z.record(z.string(), baseSettingsSchema),
// 		})
// 		.optional(),
// });

export const templateModuleSchema = z.discriminatedUnion("type", [
	descriptionModuleSchema,
	philosophyModuleSchema,
	experienceModuleSchema,
	educationModuleSchema,
	skillModuleSchema,
	languageModulesSchema,
	projectModuleSchema,
	socialMediaModuleSchema,
	strengthModuleSchema,
	statModuleSchema,
	formationModuleSchema,
	certificationModuleSchema,
	prizeModuleSchema,
	passionModuleSchema,
	expertiseModuleSchema,
	volunteeringModuleSchema,
	publicationModuleSchema,
	achievementModuleSchema,
	competenceModuleSchema,
	tagModuleSchema,
	// pendingModuleSchema,
]);

export const templateModulesSchema = z.array(templateModuleSchema);

const elmSizeSchema = z.enum(["sm", "md", "lg"]);

const fontSlugSchema = z.enum([
	"inter",
	"sourceSans",
	"openSans",
	"lato",
	"montserrat",
	"roboto",
	"nunitoSans",
	"workSans",
	"raleway",
	"dmSans",
	"poppins",
	"ibmPlexSans",
	"mulish",
	"lora",
	"playfair",
	"merriweather",
	"libreBaskerville",
	"ebGaramond",
	"sourceSerif",
	"cormorantGaramond",
]);

/** Polices « originales » : réservées à la deuxième police (option premium). */
export const secondaryFontSlugSchema = z.enum([
	"fraunces",
	"syne",
	"bricolage",
	"cinzel",
	"caveat",
	"dancingScript",
	"greatVibes",
	"satisfy",
	"amaticSc",
	"shadowsIntoLight",
	"yesevaOne",
	"marcellus",
	"josefinSans",
	"unbounded",
	"oswald",
	"poiretOne",
]);

/** Police imposée par un template pour un rôle (nom, sous-titre, titres) : catalogue de base ou secondaire. */
export const templateRoleFontSchema = z.union([fontSlugSchema, secondaryFontSlugSchema]);

/** Rôles que la deuxième police peut cibler : nom, sous-titre du CV, titres de sections. */
export const secondaryFontTargetSchema = z.enum(["headerTitle", "headerSubTitle", "sectionTitle"]);

/**
 * Décors de page (couche derrière le contenu) : formes pleines, traits, fonds.
 * Les kinds sont ajoutés au fil des templates qui en ont besoin (pas de catalogue spéculatif).
 */
export const decorKindSchema = z.enum([
	"cornerTriangle", // triangle plein dans un angle
	"columnRule", // trait vertical le long d'une colonne
	"sidebarArcFooter", // pied de sidebar creusé d'un arc (ex-`sidebarFooter`)
	"footerBand", // bandeau de couleur en bas de page, devant les fonds de colonne
	"svgShape", // forme SVG du catalogue (vagues, fonds…), couleurs dérivées de celle du CV
]);

export const decorItemSchema = z.object({
	kind: decorKindSchema,
	/** Zone de référence : page entière, colonne 0 (sidebar) ou colonne 1 (main). */
	zone: z.enum(["page", "sidebar", "main"]).default("page"),
	/** Pages concernées (`last` = dernière page du CV). */
	pages: z.enum(["first", "last", "all"]).default("all"),
	anchor: z
		.enum([
			"top-left",
			"top-right",
			"bottom-left",
			"bottom-right",
			"top",
			"bottom",
			"left",
			"right",
		])
		.default("top-left"),
	/** Couleur en token (comme `sidebarTheme`) : jamais de valeur CSS libre. */
	color: colorSelectSchema.default("primaryColor"),
	shade: z
		.enum(["-100", "-200", "-300", "-400", "-500", "-600", "-700", "-800", "-900"])
		.optional(),
	/** Côté d'un triangle ou épaisseur d'un trait, en px ; absent = valeur par défaut du type de décor. */
	size: z.number().min(1).max(1000).optional(),
	/**
	 * Triangle : ajoute à `size` l'écart de la marge de page par rapport à « sm », pour que la photo
	 * garde la même place sur le triangle quelle que soit la marge. `size` vaut donc pour la marge « sm ».
	 */
	growWithMargin: z.boolean().optional(),
	opacity: z.number().min(0).max(1).default(1),
	/** Décalage horizontal en px (négatif = vers la gauche) : un trait peut déborder dans l'écart entre colonnes. */
	offset: z.number().min(-48).max(48).optional(),
	/** Décalage vertical en px (négatif = vers le haut) : une forme peut remonter sous un header. */
	offsetY: z.number().min(-48).max(48).optional(),
	/**
	 * Espace (px) ajouté en haut de la colonne (zone `sidebar` ou `main`), au-dessus du contenu, sur
	 * les pages du décor : le contenu ne colle pas au bord haut d'un panneau. La pagination en tient compte.
	 */
	padTop: z.number().min(0).max(96).optional(),
	/**
	 * `svgShape` de la sidebar dont la forme est étirable (`stretchY` au catalogue) : le panneau prend la
	 * largeur de la colonne et la hauteur de son contenu (plus `padTop` en haut et en bas), au lieu d'une
	 * taille fixe. Il suit ainsi la marge de page et la longueur de la sidebar.
	 */
	fitContent: z.boolean().optional(),
	/** `svgShape` : clé de la forme du catalogue (obligatoire pour ce type). `size` = largeur en px. */
	shape: z.enum(DECOR_SHAPE_KEYS).optional(),
});

export const DECOR_MAX_ITEMS = 6;

export const templateLayoutSchema = z.object({
	columns: z.number().min(1),
	marge: elmSizeSchema,
	space: elmSizeSchema,
	withPhoto: z.boolean(),
	photoSide: z.enum(["left", "right"]).default("left"),
	sidebarSide: z.enum(["left", "right"]).default("left"),
	headerPlacement: z.enum(["top", "sidebar", "split"]).default("top"),
	lockPhotoSide: z.boolean().default(false),
	/** Décor de fin de CV en bas de la sidebar (dernière page) — TwoColumnSideBar uniquement. */
	sidebarFooter: z.boolean().default(false),
	/** Description du CV saisie dans le header (fixe, hors sections) : la section « Description » est masquée. */
	descriptionInHeader: z.boolean().default(false),
	/** Contacts du header `HeaderTopOne` : `inline` = icône + valeur sur une ligne ; `labeled` = titre au-dessus de la valeur, icône à gauche en haut. */
	contactsStyle: z.enum(["inline", "labeled"]).default("inline"),
	/** Décors de page ; `[]` par défaut (les CV déjà enregistrés restent valides). */
	decor: z
		.array(
			decorItemSchema
				.refine((d) => d.kind !== "svgShape" || d.shape !== undefined, {
					message: "Un décor svgShape demande une forme (`shape`)",
				})
				.refine((d) => !d.fitContent || (d.kind === "svgShape" && d.zone === "sidebar"), {
					message: "fitContent ne s'applique qu'à une forme svgShape de la sidebar",
				}),
		)
		.max(DECOR_MAX_ITEMS)
		.default([]),
	typography: z
		.object({
			fontFamily: fontSlugSchema.default("inter"), // niveau 1 : choix user (plus tard)
			roles: z
				.object({
					body: fontSlugSchema.default("inter"),
					headerTitle: templateRoleFontSchema.default("inter"),
					headerSubTitle: templateRoleFontSchema.default("inter"),
					sectionTitle: templateRoleFontSchema.default("inter"),
					accent: templateRoleFontSchema.optional(),
				})
				.default({
					body: "inter",
					headerTitle: "inter",
					headerSubTitle: "inter",
					sectionTitle: "inter",
				}),
			/** Option premium : deuxième police, limitée aux rôles de `secondaryFontTargets`. */
			secondaryFont: secondaryFontSlugSchema.optional(),
			secondaryFontTargets: z.array(secondaryFontTargetSchema).optional(),
		})
		.default({
			fontFamily: "inter",
			roles: {
				body: "inter",
				headerTitle: "inter",
				headerSubTitle: "inter",
				sectionTitle: "inter",
			},
		}),
	// `diamond` et `bubble` (cercle au coin bas-gauche cassé) : réservés aux templates
	// (pas proposés dans le dock « Photo » de l'éditeur)
	stylePhoto: z.enum(["circle", "flat", "rounded", "diamond", "bubble"]).default("circle"),
	/** Bordure de la photo (toutes formes) : couleur en token, épaisseur en px. */
	photoBorder: z
		.object({
			color: colorSelectSchema.default("primaryColor"),
			shade: z
				.enum(["-100", "-200", "-300", "-400", "-500", "-600", "-700", "-800", "-900"])
				.optional(),
			width: z.number().min(1).max(24).default(3),
		})
		.optional(),
	listStyle: z.enum(["none", "line", "point"]).default("none"),
	headerPrimaryColor: z.boolean().default(false),
	sidebarTheme: z
		.object({
			bgColor: colorSelectSchema.optional(), // primaryColor | gray | black | white
			shadeBgColor: z
				.enum(["-100", "-200", "-300", "-400", "-500", "-600", "-700", "-800", "-900"])
				.optional(),
			fg: z.enum(["auto", "black", "white"]).default("auto"),
		})
		.optional(),
	titleSection: z.object({
		textTransform: z.enum(["capitalize", "uppercase"]).default("capitalize"),
		/** Espacement des lettres des titres de section : `wide` = titres aérés (ex. modèle 6). */
		letterSpacing: z.enum(["normal", "wide"]).default("normal"),
		withIcon: z.boolean().default(false),
		iconStyle: z.enum(["icon", "flat", "rounded"]).default("icon"),
		iconColor: colorSelectSchema.optional(),
		withLigneDessous: z.boolean().default(false),
		withLigneDessus: z.boolean().default(false),
		lineWeight: z.enum(["sm", "md", "lg"]).default("sm"),
		bottomSpaceLine: z.enum(["sm", "md", "lg"]).default("sm"),
		topSpaceLine: z.enum(["sm", "md", "lg"]).default("sm"),
		bgColor: colorSelectSchema.optional(),
		shadeBgColor: z.enum(["-100", "-200", "-300", "-400", "-500"]).optional(),
		textAlign: z.enum(["left", "center", "right", "justify"]).default("left"),
	}),
	pageAccent: z
		.object({
			type: z.enum(["none", "leftBand"]).default("none"),
			width: z.enum(["sm", "md", "lg"]).default("sm"), // ex. 20% / 25% / 30%
			shade: z.enum(["-100", "-200", "-300", "-400", "-500"]).optional(),
		})
		.optional(),
});

export const templateHeaderSettingsSchema = z.object({
	title: z.object({
		...baseSettingsSchema.shape,
	}),
	subTitle: z.object({
		...baseSettingsSchema.shape,
	}),
	nom: z.object({
		...baseSettingsSchema.shape,
	}),
	prenom: z.object({
		...baseSettingsSchema.shape,
	}),
	content: z.object({
		...baseSettingsSchema.shape,
	}),
});

export const templateStructureSchema = z.object({
	// sections: z.array(z.string().min(1)),
	layout: templateLayoutSchema,
	header: z.object({
		settings: z.object({
			...templateHeaderSettingsSchema.shape,
		}),
	}),
	modules: templateModulesSchema,
});

export const templateDefaultStylesSchema = z.object({
	primaryColor: z.object({
		name: z.string().min(1),
		primary: z.string().optional().nullable(),
	}),
	slugTemplate: z.string().min(1),
	components: z
		.object({
			pageLayout: z
				.enum(["OneColumnModel", "OneColumnWithLeftBar", "TwoColumnCenter", "TwoColumnSideBar"])
				.default("OneColumnModel"),
			sidebarSide: z.enum(["left", "right"]).default("left"),
			sectionHeader: z.enum([
				"HeaderOne",
				"HeaderTwo",
				"HeaderThree",
				"HeaderFour",
				"HeaderSidebarOne",
				"HeaderSidebarTwo",
				"HeaderSplitOne",
				"HeaderSplitTwo",
				"HeaderSidebarThree",
				"HeaderSplitThree",
				"HeaderSplitFour",
				"HeaderTopOne",
				"HeaderTopTwo",
				"HeaderSplitSix",
				"HeaderSplitSeven",
				"HeaderSplitEight",
				"HeaderSplitNine",
			]),
			sectionExperience: z.object({
				component: z.enum(["SectionExperienceOne", "SectionExperienceTwo"]),
				miniature: z.enum(["MiniExperienceOne"]),
				item: z.enum(["CardExperienceOne"]).default("CardExperienceOne"),
				Label: z.string().min(1),
				icon: z.enum(["BsListCheck"]),
			}),
			sectionDescription: z.object({
				component: z.enum(["SectionDescriptionOne", "SectionDescriptionTwo"]),
				miniature: z.enum(["MiniDescriptionOne"]),
				Label: z.string().min(1),
				icon: z.enum(["BsPerson"]),
			}),
			sectionEducation: z.object({
				component: z.enum(["SectionEducationOne", "SectionEducationTwo"]),
				miniature: z.enum(["MiniEducationOne"]),
				item: z.enum(["CardEducationOne"]).default("CardEducationOne"),
				Label: z.string().min(1),
				icon: z.enum(["MdSchool"]),
			}),
			sectionSkill: z.object({
				component: z.enum(["SectionSkillOne", "SectionSkillTwo"]),
				miniature: z.enum(["MiniSkillOne"]),
				item: z.enum(["CardSkillOne"]).default("CardSkillOne"),
				group: z.enum(["CardGroupSkillOne"]).default("CardGroupSkillOne"),
				Label: z.string().min(1),
				icon: z.enum(["MdTag"]),
			}),
			sectionLanguage: z.object({
				component: z.enum(["SectionLanguageOne", "SectionLanguageTwo"]),
				miniature: z.enum(["MiniLanguageOne"]),
				item: z.enum(["CardLanguageOne"]).default("CardLanguageOne"),
				Label: z.string().min(1),
				icon: z.enum(["MdLanguage"]),
			}),
			sectionProject: z.object({
				component: z.enum(["SectionProjectOne", "SectionProjectTwo"]),
				miniature: z.enum(["MiniProjectOne"]),
				item: z.enum(["CardProjectOne"]).default("CardProjectOne"),
				Label: z.string().min(1),
				icon: z.enum(["GoProject"]),
			}),
			sectionSocialMedia: z.object({
				component: z.enum(["SectionSocialMediaOne", "SectionSocialMediaTwo"]),
				miniature: z.enum(["MiniSocialMediaOne"]),
				item: z.enum(["CardSocialMediaOne"]).default("CardSocialMediaOne"),
				Label: z.string().min(1),
				icon: z.enum(["FaGlobe"]),
			}),
			sectionStrength: z.object({
				component: z.enum(["SectionStrengthOne", "SectionStrengthTwo"]),
				miniature: z.enum(["MiniStrengthOne"]),
				item: z.enum(["CardStrengthOne"]).default("CardStrengthOne"),
				Label: z.string().min(1),
				icon: z.enum(["FaThumbsUp"]),
			}),
			sectionStat: z.object({
				component: z.enum(["SectionStatOne", "SectionStatTwo"]),
				miniature: z.enum(["MiniStatOne"]),
				item: z.enum(["CardStatOne"]).default("CardStatOne"),
				Label: z.string().min(1),
				icon: z.enum(["FaChartBar"]),
			}),
			sectionPhilosophy: z.object({
				component: z.enum(["SectionPhilosophyOne", "SectionPhilosophyTwo"]),
				miniature: z.enum(["MiniPhilosophyOne"]),
				Label: z.string().min(1),
				icon: z.enum(["FaQuoteLeft"]),
			}),
			sectionFormation: z.object({
				component: z.enum(["SectionFormationOne", "SectionFormationTwo"]),
				miniature: z.enum(["MiniFormationOne"]),
				item: z.enum(["CardFormationOne"]).default("CardFormationOne"),
				Label: z.string().min(1),
				icon: z.enum(["GiLevelTwo"]),
			}),
			sectionCertification: z.object({
				component: z.enum(["SectionCertificationOne", "SectionCertificationTwo"]),
				miniature: z.enum(["MiniCertificationOne"]),
				item: z.enum(["CardCertificationOne"]).default("CardCertificationOne"),
				Label: z.string().min(1),
				icon: z.enum(["PiCertificate"]),
			}),
			sectionPrize: z.object({
				component: z.enum(["SectionPrizeOne", "SectionPrizeTwo"]),
				miniature: z.enum(["MiniPrizeOne"]),
				item: z.enum(["CardPrizeOne"]).default("CardPrizeOne"),
				Label: z.string().min(1),
				icon: z.enum(["PiMedal"]),
			}),
			sectionPassion: z.object({
				component: z.enum(["SectionPassionOne", "SectionPassionTwo"]),
				miniature: z.enum(["MiniPassionOne"]),
				item: z.enum(["CardPassionOne"]).default("CardPassionOne"),
				Label: z.string().min(1),
				icon: z.enum(["BsBalloonHeartFill"]),
			}),
			sectionExpertise: z.object({
				component: z.enum(["SectionExpertiseOne", "SectionExpertiseTwo"]),
				miniature: z.enum(["MiniExpertiseOne"]),
				item: z.enum(["CardExpertiseOne"]).default("CardExpertiseOne"),
				Label: z.string().min(1),
				icon: z.enum(["RxMixerVertical"]),
			}),
			sectionVolunteering: z.object({
				component: z.enum(["SectionVolunteeringOne", "SectionVolunteeringTwo"]),
				miniature: z.enum(["MiniVolunteeringOne"]),
				item: z.enum(["CardVolunteeringOne"]).default("CardVolunteeringOne"),
				Label: z.string().min(1),
				icon: z.enum(["MdOutlineVolunteerActivism"]),
			}),
			sectionPublication: z.object({
				component: z.enum(["SectionPublicationOne", "SectionPublicationTwo"]),
				miniature: z.enum(["MiniPublicationOne"]),
				item: z.enum(["CardPublicationOne"]).default("CardPublicationOne"),
				Label: z.string().min(1),
				icon: z.enum(["MdArticle"]),
			}),
			sectionAchievement: z.object({
				component: z.enum(["SectionAchievementOne", "SectionAchievementTwo"]),
				miniature: z.enum(["MiniAchievementOne"]),
				item: z.enum(["CardAchievementOne"]).default("CardAchievementOne"),
				Label: z.string().min(1),
				icon: z.enum(["GiAchievement"]),
			}),
			sectionCompetence: z.object({
				component: z.enum(["SectionCompetenceOne", "SectionCompetenceTwo"]),
				miniature: z.enum(["MiniCompetenceOne"]),
				item: z.enum(["CardCompetenceOne"]).default("CardCompetenceOne"),
				group: z.enum(["CardGroupCompetenceOne"]).default("CardGroupCompetenceOne"),
				Label: z.string().min(1),
				icon: z.enum(["MdTag"]),
			}),
			sectionTag: z.object({
				component: z.enum(["SectionTagOne", "SectionTagTwo"]),
				miniature: z.enum(["MiniTagOne"]),
				item: z.enum(["CardTagOne"]).default("CardTagOne"),
				group: z.enum(["CardGroupTagOne"]).default("CardGroupTagOne"),
				Label: z.string().min(1),
				icon: z.enum(["MdTag"]),
			}),
		})
		.optional(),
});

export const createCvTemplateSchema = z.object({
	name: z.string().min(1),
	structure: templateStructureSchema,
	defaultStyles: templateDefaultStylesSchema, // comme dans Prisma / ton DTO actuel
});

export const updateCvTemplateSchema = createCvTemplateSchema.partial();

export type CreateCvTemplateInput = z.infer<typeof createCvTemplateSchema>;
export type UpdateCvTemplateInput = z.infer<typeof updateCvTemplateSchema>;
export type TemplateModule = z.infer<typeof templateModuleSchema>;
export type TemplateLayout = z.infer<typeof templateLayoutSchema>;
export type StylePhoto = NonNullable<TemplateLayout["stylePhoto"]>;
export type DecorKind = z.infer<typeof decorKindSchema>;
export type DecorItem = z.infer<typeof decorItemSchema>;
export type HeaderPlacement = NonNullable<TemplateLayout["headerPlacement"]>;
export type ElmSize = z.infer<typeof elmSizeSchema>;
export type BaseTextSettings = z.infer<typeof baseSettingsSchema>;
export type TemplateDefaultStyles = z.infer<typeof templateDefaultStylesSchema>;
export type ExperienceContentSettings = z.infer<typeof experienceContentSchema>;
export type EducationContentSettings = z.infer<typeof educationContentSchema>;
export type SkillContentSettings = z.infer<typeof skillContentSchema>;
export type LanguageContentSettings = z.infer<typeof languageContentSchema>;
export type ProjectContentSettings = z.infer<typeof projectContentSchema>;
export type SocialMediaContentSettings = z.infer<typeof socialMediaContentSchema>;
export type StrengthContentSettings = z.infer<typeof strengthContentSchema>;
export type StatContentSettings = z.infer<typeof statContentSchema>;
export type PhilosophyContentSettings = z.infer<typeof philosophyContentSchema>;
export type FormationContentSettings = z.infer<typeof formationContentSchema>;
export type CertificationContentSettings = z.infer<typeof certificationContentSchema>;
export type PrizeContentSettings = z.infer<typeof prizeContentSchema>;
export type PassionContentSettings = z.infer<typeof passionContentSchema>;
export type ExpertiseContentSettings = z.infer<typeof expertiseContentSchema>;
export type VolunteeringContentSettings = z.infer<typeof volunteeringContentSchema>;
export type PublicationContentSettings = z.infer<typeof publicationContentSchema>;
export type AchievementContentSettings = z.infer<typeof achievementContentSchema>;
export type CompetenceContentSettings = z.infer<typeof competenceContentSchema>;
export type TagContentSettings = z.infer<typeof tagContentSchema>;
