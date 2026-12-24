import {
	headerFourTokenDefaults,
	headerOneTokenDefaults,
	headerSidebarOneTokenDefaults,
	headerSidebarThreeTokenDefaults,
	headerSidebarTwoTokenDefaults,
	headerSplitEightTokenDefaults,
	headerSplitFourTokenDefaults,
	headerSplitNineTokenDefaults,
	headerSplitOneTokenDefaults,
	headerSplitSevenTokenDefaults,
	headerSplitSixTokenDefaults,
	headerSplitThreeTokenDefaults,
	headerSplitTwoTokenDefaults,
	headerThreeTokenDefaults,
	headerTopOneTokenDefaults,
	headerTopTwoTokenDefaults,
	headerTwoTokenDefaults,
	mergeTokenOverrides,
} from "./headerTokenDefaults";

type TextStyle = {
	sizeModel: string;
	weightModel: number;
	colorSelect: "primaryColor" | "gray" | "black" | "white";
	sizeSelect: "xs" | "sm" | "md" | "lg" | "xl";
	weightSelect: "xs" | "sm" | "md" | "lg" | "xl";
	withPrimaryColor: boolean;
	textAlign?: "left" | "center" | "right" | "justify";
};

export type ThemeTokens = {
	headerTitle: TextStyle;
	headerSubTitle: TextStyle;
	headerContent: TextStyle;
	headerNom: TextStyle;
	headerPrenom: TextStyle;
	sectionTitle: TextStyle;
	itemTitle: TextStyle;
	meta: TextStyle; // company, dates, ville…
	body: TextStyle; // description, missions
};

/** Champs optionnels par rôle — uniquement ce qui change vs `defaultTokens`. */
export type ThemeTokenOverrides = {
	[K in keyof ThemeTokens]?: Partial<TextStyle>;
};

/** Défaut typographique — base de tous les thèmes. */
export const defaultTokens: ThemeTokens = {
	headerTitle: {
		sizeModel: "28px",
		weightModel: 700,
		colorSelect: "primaryColor",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: true,
		textAlign: "left",
	},
	headerSubTitle: {
		sizeModel: "20px",
		weightModel: 600,
		colorSelect: "gray",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: true,
		textAlign: "left",
	},
	headerContent: {
		sizeModel: "13px",
		weightModel: 400,
		colorSelect: "black",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: false,
		textAlign: "left",
	},
	headerNom: {
		sizeModel: "16px",
		weightModel: 600,
		colorSelect: "black",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: true,
	},
	headerPrenom: {
		sizeModel: "16px",
		weightModel: 600,
		colorSelect: "black",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: true,
	},
	sectionTitle: {
		sizeModel: "18px",
		weightModel: 700,
		colorSelect: "primaryColor",
		sizeSelect: "lg",
		weightSelect: "lg",
		withPrimaryColor: true,
		textAlign: "left",
	},
	itemTitle: {
		sizeModel: "16px",
		weightModel: 600,
		colorSelect: "black",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: true,
	},
	meta: {
		sizeModel: "14px",
		weightModel: 500,
		colorSelect: "black",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: true,
	},
	body: {
		sizeModel: "13px",
		weightModel: 400,
		colorSelect: "black",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: false,
		textAlign: "left",
	},
};

/**
 * Deep-merge partiel sur `defaultTokens`.
 * Convention seed : n’écrire que les deltas ; le reste est hérité du défaut.
 * Empiler un preset header : `defineTokens(mergeTokenOverrides(headerXTokenDefaults, { … }))`.
 */
export function defineTokens(overrides: ThemeTokenOverrides = {}): ThemeTokens {
	const keys = Object.keys(defaultTokens) as (keyof ThemeTokens)[];
	const out = {} as ThemeTokens;
	for (const key of keys) {
		out[key] = { ...defaultTokens[key], ...overrides[key] };
	}
	return out;
}

/** Corps dense récurrent (Austin, Singapore, Berlin…). */
const denseBody: ThemeTokenOverrides = {
	sectionTitle: { sizeModel: "14px", weightModel: 600, colorSelect: "black" },
	itemTitle: { sizeModel: "14px", weightModel: 500 },
	meta: { sizeModel: "12px", weightModel: 400 },
	body: { sizeModel: "12px" },
};

/** Famille Denver (HeaderThree) — corps un cran plus grand. */
const denverBody: ThemeTokenOverrides = {
	sectionTitle: { sizeModel: "14px", weightModel: 600, colorSelect: "black" },
	itemTitle: { sizeModel: "14px", weightModel: 500 },
	meta: { sizeModel: "12px", weightModel: 400 },
	body: { sizeModel: "14px" },
};

// ---------------------------------------------------------------------------
// Thèmes = preset header (aligné sectionHeader) + deltas template.
// ---------------------------------------------------------------------------

/** Stockholm — HeaderOne + centrage. */
export const stockholmTokens = defineTokens(
	mergeTokenOverrides(headerOneTokenDefaults, {
		headerTitle: { textAlign: "center" },
		headerSubTitle: { textAlign: "center" },
		sectionTitle: {
			weightSelect: "sm",
			textAlign: "center",
			colorSelect: "black",
		},
	}),
);

/** Kyoto — HeaderOne pur + sections noires. */
export const kyotoTokens = defineTokens(
	mergeTokenOverrides(headerOneTokenDefaults, {
		sectionTitle: { colorSelect: "black" },
	}),
);

/**
 * Oslo — HeaderTwo catalogue, mais typo historique différente du preset :
 * on repart du preset puis on rétablit weightTitle md + sous-titre affirmé.
 */
export const osloTokens = defineTokens(
	mergeTokenOverrides(headerTwoTokenDefaults, {
		headerTitle: { colorSelect: "primaryColor", weightSelect: "md" },
		headerSubTitle: {
			weightSelect: "lg",
			sizeSelect: "lg",
			colorSelect: "gray",
		},
	}),
);

/** Denver — HeaderThree + corps. */
export const denverTokens = defineTokens(mergeTokenOverrides(headerThreeTokenDefaults, denverBody));

/** Seattle — HeaderSplitOne (comme Berlin, sans fond col 0). */
export const seattleTokens = defineTokens(
	mergeTokenOverrides(headerSplitOneTokenDefaults, denseBody),
);

/** Seoul — HeaderThree ; sections primary. */
export const seoulTokens = defineTokens(
	mergeTokenOverrides(headerThreeTokenDefaults, denverBody, {
		sectionTitle: { colorSelect: "primaryColor" },
	}),
);

/** Geneva — HeaderOne + couleurs contrastées. */
export const genevaTokens = defineTokens(
	mergeTokenOverrides(headerOneTokenDefaults, {
		headerTitle: { colorSelect: "black" },
		headerSubTitle: { colorSelect: "primaryColor" },
		sectionTitle: {
			weightSelect: "sm",
			textAlign: "center",
			colorSelect: "black",
		},
	}),
);

/** Austin — HeaderFour + sections grises / corps dense. */
export const austinTokens = defineTokens(
	mergeTokenOverrides(headerFourTokenDefaults, denseBody, {
		sectionTitle: { colorSelect: "gray" },
	}),
);

/** Portland — HeaderFour + sections noires un peu plus grandes. */
export const portlandTokens = defineTokens(
	mergeTokenOverrides(headerFourTokenDefaults, denseBody, {
		sectionTitle: { sizeModel: "16px", colorSelect: "black" },
	}),
);

/** Tallinn — HeaderFour + sections grises / corps dense. */
export const tallinnTokens = defineTokens(
	mergeTokenOverrides(headerFourTokenDefaults, denseBody, {
		sectionTitle: { colorSelect: "gray" },
	}),
);

/** Zurich — même famille que Tallinn / Austin. */
export const zurichTokens = defineTokens(
	mergeTokenOverrides(headerFourTokenDefaults, denseBody, {
		sectionTitle: { colorSelect: "gray" },
	}),
);

/** Chicago — HeaderFour pur. */
export const chicagoTokens = defineTokens(mergeTokenOverrides(headerFourTokenDefaults));

/** Tokyo — HeaderFour pur. */
export const tokyoTokens = defineTokens(mergeTokenOverrides(headerFourTokenDefaults));

/** Lisbon — HeaderThree (aligné sectionHeader). */
export const lisbonTokens = defineTokens(mergeTokenOverrides(headerThreeTokenDefaults));

/** Florence — HeaderOne (aligné sectionHeader). */
export const florenceTokens = defineTokens(mergeTokenOverrides(headerOneTokenDefaults));

/** Helsinki — HeaderOne + corps dense / sections grises. */
export const helsinkiTokens = defineTokens(
	mergeTokenOverrides(headerOneTokenDefaults, denseBody, {
		sectionTitle: { colorSelect: "gray" },
	}),
);

/** Nara — HeaderTwo + sections centrées. */
export const naraTokens = defineTokens(
	mergeTokenOverrides(headerTwoTokenDefaults, {
		sectionTitle: {
			weightSelect: "sm",
			textAlign: "center",
			colorSelect: "black",
		},
	}),
);

/** Reykjavik — HeaderTwo ; sections à gauche. */
export const reykjavikTokens = defineTokens(
	mergeTokenOverrides(headerTwoTokenDefaults, {
		sectionTitle: { weightSelect: "sm", textAlign: "left", colorSelect: "black" },
	}),
);

/** Krakow — même famille que Reykjavik. */
export const krakowTokens = defineTokens(
	mergeTokenOverrides(headerTwoTokenDefaults, {
		sectionTitle: { weightSelect: "sm", textAlign: "left", colorSelect: "black" },
	}),
);

/** Shenzhen — HeaderThree + corps Denver. */
export const shenzhenTokens = defineTokens(
	mergeTokenOverrides(headerThreeTokenDefaults, denverBody),
);

/** Eindhoven — HeaderFour + sections centrées. */
export const eindhovenTokens = defineTokens(
	mergeTokenOverrides(headerFourTokenDefaults, {
		sectionTitle: {
			weightSelect: "sm",
			textAlign: "center",
			colorSelect: "black",
		},
	}),
);

/** Oxford — même famille qu’Eindhoven. */
export const oxfordTokens = defineTokens(
	mergeTokenOverrides(headerFourTokenDefaults, {
		sectionTitle: {
			weightSelect: "sm",
			textAlign: "center",
			colorSelect: "black",
		},
	}),
);

/** Singapore — HeaderSidebarOne + corps dense. */
export const singaporeTokens = defineTokens(
	mergeTokenOverrides(headerSidebarOneTokenDefaults, denseBody),
);

/**
 * Nom posé sur une sidebar sombre : dans la couleur du CV, il est illisible (contraste de 1,1 à 1,5).
 * `black` suit le texte de la colonne (`useInputCvColor`) : blanc sur fond sombre, noir sans fond.
 */
const darkSidebarName: ThemeTokenOverrides = { headerTitle: { colorSelect: "black" } };

/** Toronto — HeaderSidebarOne + corps dense. */
export const torontoTokens = defineTokens(
	mergeTokenOverrides(headerSidebarOneTokenDefaults, denseBody, darkSidebarName),
);

/** Berlin — HeaderSplitOne + corps dense. */
export const berlinTokens = defineTokens(
	mergeTokenOverrides(headerSplitOneTokenDefaults, denseBody),
);

/** Hamburg — HeaderSplitOne + corps dense (sidebar sombre type Toronto). */
export const hamburgTokens = defineTokens(
	mergeTokenOverrides(headerSplitOneTokenDefaults, denseBody),
);

/** Frankfurt — HeaderSidebarOne + corps dense. */
export const frankfurtTokens = defineTokens(
	mergeTokenOverrides(headerSidebarOneTokenDefaults, denseBody),
);

/** Vienna — HeaderOne (vitrine TwoColumnCenter). */
export const viennaTokens = defineTokens(mergeTokenOverrides(headerOneTokenDefaults));

/** Prague — HeaderTwo (TwoColumnCenter). */
export const pragueTokens = defineTokens(
	mergeTokenOverrides(headerTwoTokenDefaults, {
		sectionTitle: { weightSelect: "sm", textAlign: "left", colorSelect: "black" },
	}),
);

/** Budapest — HeaderThree (TwoColumnCenter). */
export const budapestTokens = defineTokens(
	mergeTokenOverrides(headerThreeTokenDefaults, denverBody),
);

/** Madrid — HeaderFour bandeau gris (TwoColumnCenter). */
export const madridTokens = defineTokens(
	mergeTokenOverrides(headerFourTokenDefaults, denseBody, {
		sectionTitle: { colorSelect: "gray" },
	}),
);

/** Barcelona — HeaderFour bandeau primary (TwoColumnCenter). */
export const barcelonaTokens = defineTokens(
	mergeTokenOverrides(headerFourTokenDefaults, denseBody, {
		sectionTitle: { colorSelect: "primaryColor" },
	}),
);

/** Munich — HeaderSplitOne (TwoColumnCenter 50/50). */
export const munichTokens = defineTokens(
	mergeTokenOverrides(headerSplitOneTokenDefaults, denseBody),
);

/** Milan — HeaderSidebarOne en sidebar (TwoColumnCenter 50/50). */
export const milanTokens = defineTokens(
	mergeTokenOverrides(headerSidebarOneTokenDefaults, denseBody),
);

/** Genoa — HeaderSidebarOne Center, sans sidebarTheme. */
export const genoaTokens = defineTokens(
	mergeTokenOverrides(headerSidebarOneTokenDefaults, denseBody),
);

/** Naples — HeaderSidebarOne Center, sidebar sombre type Hamburg. */
export const naplesTokens = defineTokens(
	mergeTokenOverrides(headerSidebarOneTokenDefaults, denseBody, darkSidebarName),
);

/** Lyon — HeaderSplitOne Center, sans sidebarTheme. */
export const lyonTokens = defineTokens(mergeTokenOverrides(headerSplitOneTokenDefaults, denseBody));

/** Bordeaux — HeaderSplitOne Center, sidebar sombre type Hamburg. */
export const bordeauxTokens = defineTokens(
	mergeTokenOverrides(headerSplitOneTokenDefaults, denseBody),
);

/** Amsterdam — HeaderSplitTwo (photo seule en col 0) + corps dense. */
export const amsterdamTokens = defineTokens(
	mergeTokenOverrides(headerSplitTwoTokenDefaults, denseBody),
);

/** Rotterdam — HeaderSplitTwo, sidebar sombre type Hamburg. */
export const rotterdamTokens = defineTokens(
	mergeTokenOverrides(headerSplitTwoTokenDefaults, denseBody),
);

/** Dublin — HeaderSplitTwo, sidebar blanche. */
export const dublinTokens = defineTokens(
	mergeTokenOverrides(headerSplitTwoTokenDefaults, denseBody),
);

/** Antwerp — HeaderSplitTwo Center, sidebar claire. */
export const antwerpTokens = defineTokens(
	mergeTokenOverrides(headerSplitTwoTokenDefaults, denseBody),
);

/** Cologne — HeaderSplitTwo Center, sidebar sombre type Bordeaux. */
export const cologneTokens = defineTokens(
	mergeTokenOverrides(headerSplitTwoTokenDefaults, denseBody),
);

/** Ghent — HeaderSplitTwo Center, sidebar blanche. */
export const ghentTokens = defineTokens(
	mergeTokenOverrides(headerSplitTwoTokenDefaults, denseBody),
);

/** Brussels — HeaderSidebarTwo, sidebar claire. */
export const brusselsTokens = defineTokens(
	mergeTokenOverrides(headerSidebarTwoTokenDefaults, denseBody),
);

/** Copenhagen — HeaderSidebarTwo, sidebar blanche. */
export const copenhagenTokens = defineTokens(
	mergeTokenOverrides(headerSidebarTwoTokenDefaults, denseBody),
);

/** Glasgow — HeaderSidebarTwo, sidebar sombre type Hamburg. */
export const glasgowTokens = defineTokens(
	mergeTokenOverrides(headerSidebarTwoTokenDefaults, denseBody, darkSidebarName),
);

/** Bruges — HeaderSidebarTwo Center, sidebar claire. */
export const brugesTokens = defineTokens(
	mergeTokenOverrides(headerSidebarTwoTokenDefaults, denseBody),
);

/** Porto — HeaderSidebarTwo Center, sidebar blanche. */
export const portoTokens = defineTokens(
	mergeTokenOverrides(headerSidebarTwoTokenDefaults, denseBody),
);

/** Bilbao — HeaderSidebarTwo Center, sidebar sombre type Hamburg. */
export const bilbaoTokens = defineTokens(
	mergeTokenOverrides(headerSidebarTwoTokenDefaults, denseBody, darkSidebarName),
);

/** Seville — HeaderSidebarThree (bandeau couleur en sidebar) + corps dense. */
export const sevilleTokens = defineTokens(
	mergeTokenOverrides(headerSidebarThreeTokenDefaults, denseBody),
);

/** Santiago — HeaderSplitNine (nom blanc dans le bandeau), titres de section en bandeau, corps dense. */
export const santiagoTokens = defineTokens(
	mergeTokenOverrides(headerSplitNineTokenDefaults, denseBody, {
		sectionTitle: {
			sizeModel: "15px",
			weightModel: 700,
			colorSelect: "black",
			textAlign: "center",
		},
	}),
);

/** Bogota — HeaderSplitEight (nom en trait léger), titres de section fins et noirs, corps dense. */
export const bogotaTokens = defineTokens(
	mergeTokenOverrides(headerSplitEightTokenDefaults, denseBody, {
		sectionTitle: { sizeModel: "22px", weightModel: 300, colorSelect: "black" },
	}),
);

/** Accra — HeaderSplitSeven (nom en police display), titres de section fins et noirs, corps dense. */
export const accraTokens = defineTokens(
	mergeTokenOverrides(headerSplitSevenTokenDefaults, denseBody, {
		sectionTitle: { sizeModel: "26px", weightModel: 400, colorSelect: "black" },
	}),
);

/** Quito — HeaderSplitSix (nom sur deux lignes, trait derrière), titres de section noirs, corps dense. */
export const quitoTokens = defineTokens(
	mergeTokenOverrides(headerSplitSixTokenDefaults, denseBody, {
		sectionTitle: { colorSelect: "black" },
	}),
);

/** Lima — HeaderTopOne (photo à droite), nom et titres de section dans la couleur du CV, corps dense. */
export const limaTokens = defineTokens(
	mergeTokenOverrides(headerTopOneTokenDefaults, denseBody, {
		headerNom: { colorSelect: "primaryColor" },
		headerPrenom: { colorSelect: "primaryColor" },
		headerTitle: { colorSelect: "primaryColor" },
		sectionTitle: { colorSelect: "primaryColor" },
	}),
);

/** Venice — HeaderTopOne (description + contacts en rangée) + corps dense, titres de section en couleur. */
export const veniceTokens = defineTokens(
	mergeTokenOverrides(headerTopOneTokenDefaults, denseBody, {
		sectionTitle: { colorSelect: "primaryColor" },
	}),
);

/** Athens — HeaderSplitOne + corps dense (sidebar sombre, photo en losange). */
export const athensTokens = defineTokens(
	mergeTokenOverrides(headerSplitOneTokenDefaults, denseBody),
);

/** Rome — HeaderSplitFour (bandeau gris + barre d'accent) + corps dense. */
export const romeTokens = defineTokens(
	mergeTokenOverrides(headerSplitFourTokenDefaults, denseBody),
);

/** Valencia — HeaderSplitThree (grand nom + pastille) + corps dense. */
export const valenciaTokens = defineTokens(
	mergeTokenOverrides(headerSplitThreeTokenDefaults, denseBody),
);

/** Nairobi — HeaderTopTwo (carte de couleur), titres de section noirs en gras, corps dense. */
export const nairobiTokens = defineTokens(
	mergeTokenOverrides(headerTopTwoTokenDefaults, denseBody, {
		sectionTitle: { colorSelect: "black" },
	}),
);
