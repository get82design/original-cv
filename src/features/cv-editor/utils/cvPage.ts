/** Dimensions visuelles A4 de l’éditeur CV (px). */
export const CV_PAGE_WIDTH = 940;
export const CV_PAGE_HEIGHT = 1300;

/**
 * Échelle d’affichage de la feuille A4 dans un conteneur de largeur donnée (mobile / petit écran).
 * Jamais > 1 (pas d’agrandissement) ; 1 si la largeur est inconnue.
 */
export function cvPageScaleForWidth(containerWidth: number): number {
	if (!Number.isFinite(containerWidth) || containerWidth <= 0) return 1;
	return Math.min(1, containerWidth / CV_PAGE_WIDTH);
}

/**
 * Mode d’affichage de l’éditeur selon les breakpoints (md 768 / lg 1024 / xl 1440).
 * - < lg : mode mobile (feuille A4 mise à l’échelle, feuille de réglages, bandeau « grand écran »)
 * - < md : panneau de réglages mobile sticky en plus
 * - lg : dock repliable (fermé par défaut) · xl : dock toujours ouvert
 */
export function cvEditorViewMode({
	isMd,
	isLg,
	isXl,
	dockOpen,
}: {
	isMd: boolean;
	isLg: boolean;
	isXl: boolean;
	dockOpen: boolean;
}) {
	return {
		mobile: !isLg,
		mobilePanel: !isMd && !isLg,
		dockCollapsible: isLg && !isXl,
		dockVisible: isLg && (isXl || dockOpen),
	};
}

/** Panneau de réglages (dock) : largeur et marge droite (px). */
const CV_DOCK = { width: 400, right: 16 } as const;
const CV_DOCK_COMPACT = { width: 372, right: 12 } as const;

/**
 * Dimensions du dock. De 1440 à 1535 px avec la barre latérale (connecté), page A4 et dock normal
 * ne tiennent pas côte à côte : dock plus étroit et feuille calée à gauche.
 */
export function cvDockLayout({
	isXl,
	isWide,
	withNavBar,
}: {
	isXl: boolean;
	/** ≥ 1536 px : la place suffit pour le dock normal. */
	isWide: boolean;
	withNavBar: boolean;
}) {
	const compact = isXl && !isWide && withNavBar;
	return { compact, ...(compact ? CV_DOCK_COMPACT : CV_DOCK) };
}

/** Padding Tailwind p-8 / p-12 / p-16 → px (1rem = 16). */
export const CV_PAGE_PAD_PX = { sm: 32, md: 48, lg: 64 } as const;

/** Réserve bas de page pour CvSignature (bottom-3 + logo h-7 + marge). */
export const CV_SIGNATURE_RESERVE_PX = 48;

export type CvMarge = keyof typeof CV_PAGE_PAD_PX;

export function cvPageContentHeight(
	marge: CvMarge = "md",
	options?: { signatureReservePx?: number },
): number {
	const pad = CV_PAGE_PAD_PX[marge] ?? CV_PAGE_PAD_PX.md;
	const reserve =
		options?.signatureReservePx !== undefined
			? options.signatureReservePx
			: CV_SIGNATURE_RESERVE_PX;
	return CV_PAGE_HEIGHT - 2 * pad - reserve;
}

/** Mesures d’une section dont les éléments sont empilés : elle peut être coupée entre deux d’entre eux. */
export type SectionSplit = {
	/** Du haut de la section au premier élément (titre compris). */
	lead: number;
	/** Idem pour une suite de section, sans le titre. */
	leadNext: number;
	/** Espace entre deux éléments. */
	gap: number;
	/** Du dernier élément au bas de la section. */
	trail: number;
	/** Hauteur de chaque élément, dans l’ordre. */
	items: readonly number[];
};

/** Morceau de section posé sur une page. `to` exclu ; `null` = jusqu’à la fin de la section. */
export type SectionPart = {
	id: string;
	from: number;
	to: number | null;
	/** Plus haut que la page, sans coupure possible : la fin peut être masquée dans le PDF. */
	overflow: boolean;
};

export type PackSectionsInput = {
	/** IDs de sections dans l’ordre d’affichage. */
	sectionIds: string[];
	/** Hauteurs mesurées (px). Absentes → 0. */
	heights: ReadonlyMap<string, number>;
	/** Sections qui peuvent être coupées entre deux éléments (les autres restent entières). */
	splits?: ReadonlyMap<string, SectionSplit> | undefined;
	/** Hauteur du header (page 1 uniquement). */
	headerHeight: number;
	/** Hauteur utile de contenu par page (hors padding / signature). */
	contentHeight: number;
};

function sectionPartHeight(split: SectionSplit, from: number, to: number): number {
	const items = split.items.slice(from, to);
	return (
		(from === 0 ? split.lead : split.leadNext) +
		items.reduce((sum, h) => sum + h, 0) +
		split.gap * Math.max(0, items.length - 1) +
		split.trail
	);
}

/**
 * Répartit les sections sur N pages.
 * Page 1 : header + sections tant que ça tient. Pages 2+ : la suite (sans header).
 * Une section qui ne tient pas est coupée entre deux éléments si `splits` la connaît, sinon elle
 * passe entière à la page suivante. Le titre reste toujours avec au moins un élément.
 */
export function packSectionsIntoPages(input: PackSectionsInput): SectionPart[][] {
	const { sectionIds, heights, splits, headerHeight, contentHeight } = input;
	const limit = Math.max(1, contentHeight);
	let page: SectionPart[] = [];
	const pages = [page];
	let used = Math.max(0, headerHeight);

	const nextPage = () => {
		page = [];
		pages.push(page);
		used = 0;
	};
	const place = (part: Omit<SectionPart, "overflow">, height: number) => {
		page.push({ ...part, overflow: used + height > limit });
		used += height;
	};

	for (const id of sectionIds) {
		const split = splits?.get(id);
		if (!split || split.items.length < 2) {
			const height = Math.max(0, heights.get(id) ?? 0);
			// Page 1 sans section : ne laisser le header seul que si la section tient sur une page vide
			const canMove = page.length > 0 || (used > 0 && height <= limit);
			if (used + height > limit && canMove) nextPage();
			place({ id, from: 0, to: null }, height);
			continue;
		}

		const count = split.items.length;
		let from = 0;
		while (from < count) {
			let to = from;
			while (to < count && used + sectionPartHeight(split, from, to + 1) <= limit) to++;
			if (to === from) {
				const alone = sectionPartHeight(split, from, from + 1);
				if (page.length > 0 || (used > 0 && alone <= limit)) {
					nextPage();
					continue;
				}
				to = from + 1; // un seul élément plus haut que la page : rien à couper
			}
			const isEnd = to >= count;
			place({ id, from, to: isEnd ? null : to }, sectionPartHeight(split, from, to));
			from = to;
			if (!isEnd) nextPage();
		}
	}

	return pages;
}

export type TwoColumnPageSlot = {
	sidebar: SectionPart[];
	main: SectionPart[];
};

/** Clé stable d’un morceau de section. */
export function sectionPartKey(part: SectionPart): string {
	return part.from === 0 ? part.id : `${part.id}@${part.from}`;
}

/** Clé React stable pour une feuille 2 colonnes (contenu, pas l’index). */
export function twoColumnPageKey(page: TwoColumnPageSlot): string {
	const side = page.sidebar.map(sectionPartKey).join("+") || "_";
	const main = page.main.map(sectionPartKey).join("+") || "_";
	return `2col-${side}__${main}`;
}

/**
 * Fusionne deux flux de pages (sidebar / main) en N feuilles.
 * Une colonne peut être vide sur les dernières pages (chrome conservé).
 */
export function mergeTwoColumnPages(
	sidebarPages: SectionPart[][],
	mainPages: SectionPart[][],
): TwoColumnPageSlot[] {
	const n = Math.max(sidebarPages.length, mainPages.length, 1);
	const slots: TwoColumnPageSlot[] = [];
	for (let i = 0; i < n; i++) {
		slots.push({
			sidebar: sidebarPages[i] ?? [],
			main: mainPages[i] ?? [],
		});
	}
	return slots;
}
