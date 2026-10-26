import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";

export const useChangeTextFormat = (dataInput: {
	model: BaseTextSettings;
	changeSize: "1px" | "2px" | "4px";
}) => {
	let size: string = dataInput.model?.sizeModel;
	let weight: number = dataInput.model?.weightModel;

	const getSize = () => {
		if (dataInput.model?.sizeSelect === "xs") {
			size = `calc(${dataInput.model?.sizeModel} - 2 * ${dataInput.changeSize})`;
		}
		if (dataInput.model?.sizeSelect === "sm") {
			size = `calc(${dataInput.model?.sizeModel} - ${dataInput.changeSize})`;
		}
		if (dataInput.model?.sizeSelect === "lg") {
			size = `calc(${dataInput.model?.sizeModel} + ${dataInput.changeSize})`;
		}
		if (dataInput.model?.sizeSelect === "xl") {
			size = `calc(${dataInput.model?.sizeModel} + 2 * ${dataInput.changeSize})`;
		}
		return size;
	};

	const getWeight = () => {
		if (dataInput.model?.weightSelect === "xs") {
			weight = dataInput.model?.weightModel - 200;
		}
		if (dataInput.model?.weightSelect === "sm") {
			weight = dataInput.model?.weightModel - 100;
		}
		if (dataInput.model?.weightSelect === "lg") {
			weight = dataInput.model?.weightModel + 100;
		}
		if (dataInput.model?.weightSelect === "xl") {
			weight = dataInput.model?.weightModel + 200;
		}
		// return fontweight.find((font) => font.value === weight).name;
		return weight;
	};

	return { getSize, getWeight };
};

/** Rôles que la deuxième police peut cibler (le nom, le sous-titre, les titres de sections). */
export type SecondaryFontTarget = "headerTitle" | "headerSubTitle" | "sectionTitle";

export function getCvTypographyVars(typography?: {
	fontFamily?: FontSlug;
	roles?: Partial<
		Record<"body", FontSlug> &
			Record<"headerTitle" | "headerSubTitle" | "sectionTitle" | "accent", RoleFontSlug>
	>;
	secondaryFont?: SecondaryFontSlug;
	secondaryFontTargets?: readonly SecondaryFontTarget[];
}) {
	const toVar = (slug: FontSlug) => `var(${FONT_CATALOG[slug].cssVar})`;
	const userFont = typography?.fontFamily ?? "inter";
	const roles = typography?.roles ?? {};
	const templateBody = roles.body ?? userFont;

	const roleVar = (slug: RoleFontSlug) =>
		slug in FONT_CATALOG
			? toVar(slug as FontSlug)
			: `var(${SECONDARY_FONT_CATALOG[slug as SecondaryFontSlug].cssVar})`;
	const resolve = (role?: RoleFontSlug) =>
		role && role !== templateBody ? roleVar(role) : toVar(userFont);

	// Deuxième police : uniquement sur les rôles ciblés, jamais sur le corps du CV.
	const secondary = typography?.secondaryFont
		? `var(${SECONDARY_FONT_CATALOG[typography.secondaryFont].cssVar})`
		: null;
	const targets = typography?.secondaryFontTargets ?? [];
	const resolveRole = (target: SecondaryFontTarget, templateRole?: RoleFontSlug) =>
		secondary && targets.includes(target) ? secondary : resolve(templateRole);

	return {
		"--cv-font-body": toVar(userFont),
		"--cv-font-headerTitle": resolveRole("headerTitle", roles.headerTitle),
		"--cv-font-headerSubTitle": resolveRole("headerSubTitle", roles.headerSubTitle),
		"--cv-font-sectionTitle": resolveRole("sectionTitle", roles.sectionTitle),
		"--cv-font-accent": resolve(roles.accent ?? roles.headerTitle),
	};
}

/**
 * Polices « originales » proposées en deuxième police (option premium).
 * Clés = `secondaryFontSlugSchema` ; variables chargées dans `src/styles/cvFonts.ts`.
 */
export const SECONDARY_FONT_CATALOG = {
	fraunces: { label: "Fraunces", cssVar: "--font-fraunces" },
	syne: { label: "Syne", cssVar: "--font-syne" },
	bricolage: { label: "Bricolage Grotesque", cssVar: "--font-bricolage" },
	cinzel: { label: "Cinzel", cssVar: "--font-cinzel" },
	caveat: { label: "Caveat", cssVar: "--font-caveat" },
	dancingScript: { label: "Dancing Script", cssVar: "--font-dancingScript" },
	greatVibes: { label: "Great Vibes", cssVar: "--font-greatVibes" },
	satisfy: { label: "Satisfy", cssVar: "--font-satisfy" },
	amaticSc: { label: "Amatic SC", cssVar: "--font-amaticSc" },
	shadowsIntoLight: { label: "Shadows Into Light", cssVar: "--font-shadowsIntoLight" },
	yesevaOne: { label: "Yeseva One", cssVar: "--font-yesevaOne" },
	marcellus: { label: "Marcellus", cssVar: "--font-marcellus" },
	josefinSans: { label: "Josefin Sans", cssVar: "--font-josefinSans" },
	unbounded: { label: "Unbounded", cssVar: "--font-unbounded" },
	oswald: { label: "Oswald", cssVar: "--font-oswald" },
	poiretOne: { label: "Poiret One", cssVar: "--font-poiretOne" },
} as const;

export type SecondaryFontSlug = keyof typeof SECONDARY_FONT_CATALOG;

/** Police qu'un template peut imposer pour un rôle : catalogue de base ou secondaire. */
export type RoleFontSlug = FontSlug | SecondaryFontSlug;

export const FONT_CATALOG = {
	inter: { label: "Inter", cssVar: "--font-inter" },
	sourceSans: { label: "Source Sans 3", cssVar: "--font-sourceSans" },
	openSans: { label: "Open Sans", cssVar: "--font-openSans" },
	lato: { label: "Lato", cssVar: "--font-lato" },
	montserrat: { label: "Montserrat", cssVar: "--font-montserrat" },
	roboto: { label: "Roboto", cssVar: "--font-roboto" },
	nunitoSans: { label: "Nunito Sans", cssVar: "--font-nunitoSans" },
	workSans: { label: "Work Sans", cssVar: "--font-workSans" },
	raleway: { label: "Raleway", cssVar: "--font-raleway" },
	dmSans: { label: "DM Sans", cssVar: "--font-dmSans" },
	poppins: { label: "Poppins", cssVar: "--font-poppins" },
	ibmPlexSans: { label: "IBM Plex Sans", cssVar: "--font-ibmPlexSans" },
	mulish: { label: "Mulish", cssVar: "--font-mulish" },
	lora: { label: "Lora", cssVar: "--font-lora" },
	playfair: { label: "Playfair Display", cssVar: "--font-playfair" },
	merriweather: { label: "Merriweather", cssVar: "--font-merriweather" },
	libreBaskerville: { label: "Libre Baskerville", cssVar: "--font-libreBaskerville" },
	ebGaramond: { label: "EB Garamond", cssVar: "--font-ebGaramond" },
	sourceSerif: { label: "Source Serif 4", cssVar: "--font-sourceSerif" },
	cormorantGaramond: { label: "Cormorant Garamond", cssVar: "--font-cormorantGaramond" },
} as const;

export type FontSlug = keyof typeof FONT_CATALOG;
