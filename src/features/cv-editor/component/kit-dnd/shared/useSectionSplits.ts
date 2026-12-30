import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SectionSplit } from "@/features/cv-editor/utils/cvPage";

/** Attributs posés sur le DOM : morceau de section (id, index de départ) et élément découpable. */
export const SECTION_PART_ATTR = "data-cv-part";
export const SECTION_PART_FROM_ATTR = "data-cv-part-from";
export const SPLIT_ITEM_ATTR = "data-cv-split-item";

const MEASURE_DELAY_MS = 120;
const TOLERANCE_PX = 2;

export type MeasuredPart = {
	id: string;
	isContinuation: boolean;
	lead: number;
	trail: number;
	/** Éléments sur une seule colonne (sinon la section reste entière). */
	stacked: boolean;
	items: { top: number; height: number }[];
};

/** Assemble les morceaux affichés (dans l’ordre des pages) en mesures par section. */
export function buildSectionSplits(
	parts: readonly MeasuredPart[],
	previous: ReadonlyMap<string, SectionSplit>,
): Map<string, SectionSplit> {
	const byId = new Map<string, MeasuredPart[]>();
	for (const part of parts) byId.set(part.id, [...(byId.get(part.id) ?? []), part]);

	const splits = new Map<string, SectionSplit>();
	for (const [id, sectionParts] of byId) {
		const filled = sectionParts.filter((p) => p.items.length > 0);
		const first = filled.find((p) => !p.isContinuation);
		const next = filled.find((p) => p.isContinuation);
		if (!first || filled.some((p) => !p.stacked)) continue;

		const known = previous.get(id);
		const gaps = filled.flatMap((p) =>
			p.items.slice(1).map((item, i) => {
				const before = p.items[i];
				return before ? item.top - before.top - before.height : 0;
			}),
		);
		splits.set(id, {
			lead: first.lead,
			// Pas encore de suite affichée : même place que le début, corrigé à la mesure suivante
			leadNext: next?.lead ?? known?.leadNext ?? first.lead,
			gap: gaps.length > 0 ? Math.max(...gaps) : (known?.gap ?? 0),
			trail: Math.max(...filled.map((p) => p.trail)),
			items: filled.flatMap((p) => p.items.map((item) => item.height)),
		});
	}
	return splits;
}

/** Mêmes mesures à la tolérance près : évite les boucles mesure → pages → mesure. */
export function sameSplits(
	a: ReadonlyMap<string, SectionSplit>,
	b: ReadonlyMap<string, SectionSplit>,
): boolean {
	const near = (x: number, y: number) => Math.abs(x - y) < TOLERANCE_PX;
	if (a.size !== b.size) return false;
	for (const [id, x] of a) {
		const y = b.get(id);
		if (!y || x.items.length !== y.items.length) return false;
		if (!near(x.lead, y.lead) || !near(x.leadNext, y.leadNext)) return false;
		if (!near(x.gap, y.gap) || !near(x.trail, y.trail)) return false;
		if (x.items.some((height, i) => !near(height, y.items[i] ?? -1))) return false;
	}
	return true;
}

/** Haut de l’élément dans le document, sans l’échelle mobile ni les transformations du DnD. */
function layoutTop(el: HTMLElement): number {
	let top = 0;
	let node: HTMLElement | null = el;
	while (node) {
		top += node.offsetTop + (node === el ? 0 : node.clientTop);
		node = node.offsetParent as HTMLElement | null;
	}
	return top;
}

function layoutHeight(el: HTMLElement): number {
	const height = Number.parseFloat(getComputedStyle(el).height);
	return Number.isFinite(height) ? height : el.offsetHeight;
}

function measurePart(el: HTMLElement): MeasuredPart {
	const top = layoutTop(el);
	const nodes = [...el.querySelectorAll<HTMLElement>(`[${SPLIT_ITEM_ATTR}]`)];
	const items = nodes.map((node) => ({ top: layoutTop(node), height: layoutHeight(node) }));
	const first = items[0];
	const last = items[items.length - 1];
	return {
		id: el.getAttribute(SECTION_PART_ATTR) ?? "",
		isContinuation: el.getAttribute(SECTION_PART_FROM_ATTR) !== "0",
		lead: first ? first.top - top : 0,
		trail: last ? Math.max(0, top + layoutHeight(el) - last.top - last.height) : 0,
		stacked: nodes.every(
			(node) => node.offsetWidth >= 0.9 * (node.parentElement?.clientWidth ?? node.offsetWidth),
		),
		items,
	};
}

/**
 * Mesure les éléments découpables des sections affichées sous `rootRef`, pour couper une longue
 * section entre deux éléments. Chaque élément est affiché une seule fois : l’ordre du DOM suffit.
 */
export function useSectionSplits(rootRef: RefObject<HTMLElement | null>) {
	const [splits, setSplits] = useState<ReadonlyMap<string, SectionSplit>>(() => new Map());
	const observer = useRef<ResizeObserver | null>(null);
	const observed = useRef<HTMLElement[]>([]);
	const timer = useRef<number | null>(null);

	const schedule = useCallback(() => {
		if (timer.current != null) window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => {
			timer.current = null;
			const root = rootRef.current;
			if (!root) return;
			const parts = [...root.querySelectorAll<HTMLElement>(`[${SECTION_PART_ATTR}]`)].map(
				measurePart,
			);
			setSplits((prev) => {
				const next = buildSectionSplits(parts, prev);
				return sameSplits(prev, next) ? prev : next;
			});
		}, MEASURE_DELAY_MS);
	}, [rootRef]);

	// À chaque rendu : (dés)observe les éléments apparus, déplacés ou retirés
	useLayoutEffect(() => {
		const root = rootRef.current;
		if (!root) return;
		const nodes = [
			...root.querySelectorAll<HTMLElement>(`[${SECTION_PART_ATTR}], [${SPLIT_ITEM_ATTR}]`),
		];
		const previous = observed.current;
		if (nodes.length === previous.length && nodes.every((node, i) => node === previous[i])) return;

		observer.current ??= new ResizeObserver(schedule);
		const kept = new Set(nodes);
		const known = new Set(previous);
		for (const node of previous) if (!kept.has(node)) observer.current.unobserve(node);
		for (const node of nodes) if (!known.has(node)) observer.current.observe(node);
		observed.current = nodes;
		schedule();
	});

	useEffect(
		() => () => {
			if (timer.current != null) window.clearTimeout(timer.current);
			observer.current?.disconnect();
			observer.current = null;
			observed.current = [];
		},
		[],
	);

	return splits;
}
