import type { ComponentType } from "react";
import type { TemplateDefaultStyles } from "@/services/schemas/cvTemplate.schema";
import { HeaderFour } from "../../components/headers/HeaderFour";
import { HeaderOne } from "../../components/headers/HeaderOne";
import { HeaderSidebarOne } from "../../components/headers/HeaderSidebarOne";
import { HeaderSidebarThree } from "../../components/headers/HeaderSidebarThree";
import { HeaderSidebarTwo } from "../../components/headers/HeaderSidebarTwo";
import {
	HeaderSplitEightMain,
	HeaderSplitEightSidebar,
} from "../../components/headers/HeaderSplitEight";
import {
	HeaderSplitFourMain,
	HeaderSplitFourSidebar,
} from "../../components/headers/HeaderSplitFour";
import {
	HeaderSplitNineMain,
	HeaderSplitNineSidebar,
} from "../../components/headers/HeaderSplitNine";
import { HeaderSplitOneMain, HeaderSplitOneSidebar } from "../../components/headers/HeaderSplitOne";
import {
	HeaderSplitSevenMain,
	HeaderSplitSevenSidebar,
} from "../../components/headers/HeaderSplitSeven";
import { HeaderSplitSixMain, HeaderSplitSixSidebar } from "../../components/headers/HeaderSplitSix";
import {
	HeaderSplitThreeMain,
	HeaderSplitThreeSidebar,
} from "../../components/headers/HeaderSplitThree";
import { HeaderSplitTwoMain, HeaderSplitTwoSidebar } from "../../components/headers/HeaderSplitTwo";
import { HeaderThree } from "../../components/headers/HeaderThree";
import { HeaderTopOne } from "../../components/headers/HeaderTopOne";
import { HeaderTopTwo } from "../../components/headers/HeaderTopTwo";
import { HeaderTwo } from "../../components/headers/HeaderTwo";

/** Header monobloc (`top` / `sidebar`) — HeaderOne…Four, HeaderSidebar* (futurs HeaderTop*). */
export type HeaderMonoEntry = {
	kind: "mono";
	Component: ComponentType;
};

/** Header réparti sur 2 colonnes (`split`) — HeaderSplitOne, HeaderSplitTwo… */
export type HeaderSplitEntry = {
	kind: "split";
	Sidebar: ComponentType;
	Main: ComponentType;
};

export type HeaderEntry = HeaderMonoEntry | HeaderSplitEntry;

const DefaultMono: HeaderMonoEntry = { kind: "mono", Component: HeaderOne };

const DefaultSplit: HeaderSplitEntry = {
	kind: "split",
	Sidebar: HeaderSplitOneSidebar,
	Main: HeaderSplitOneMain,
};

export const HeaderRegister: Record<string, HeaderEntry> = {
	HeaderOne: { kind: "mono", Component: HeaderOne },
	HeaderTwo: { kind: "mono", Component: HeaderTwo },
	HeaderThree: { kind: "mono", Component: HeaderThree },
	HeaderFour: { kind: "mono", Component: HeaderFour },
	HeaderTopOne: { kind: "mono", Component: HeaderTopOne },
	HeaderTopTwo: { kind: "mono", Component: HeaderTopTwo },
	HeaderSidebarOne: { kind: "mono", Component: HeaderSidebarOne },
	HeaderSidebarTwo: { kind: "mono", Component: HeaderSidebarTwo },
	HeaderSidebarThree: { kind: "mono", Component: HeaderSidebarThree },
	HeaderSplitOne: DefaultSplit,
	HeaderSplitTwo: {
		kind: "split",
		Sidebar: HeaderSplitTwoSidebar,
		Main: HeaderSplitTwoMain,
	},
	HeaderSplitThree: {
		kind: "split",
		Sidebar: HeaderSplitThreeSidebar,
		Main: HeaderSplitThreeMain,
	},
	HeaderSplitNine: {
		kind: "split",
		Sidebar: HeaderSplitNineSidebar,
		Main: HeaderSplitNineMain,
	},
	HeaderSplitEight: {
		kind: "split",
		Sidebar: HeaderSplitEightSidebar,
		Main: HeaderSplitEightMain,
	},
	HeaderSplitSeven: {
		kind: "split",
		Sidebar: HeaderSplitSevenSidebar,
		Main: HeaderSplitSevenMain,
	},
	HeaderSplitSix: {
		kind: "split",
		Sidebar: HeaderSplitSixSidebar,
		Main: HeaderSplitSixMain,
	},
	HeaderSplitFour: {
		kind: "split",
		Sidebar: HeaderSplitFourSidebar,
		Main: HeaderSplitFourMain,
	},
};

/** Résout une entrée registre (fallback mono = HeaderOne). */
export function resolveHeaderEntry(sectionHeader: string | undefined | null): HeaderEntry {
	if (!sectionHeader) return DefaultMono;
	return HeaderRegister[sectionHeader] ?? DefaultMono;
}

/** Entrée split pour `headerPlacement: "split"` (fallback HeaderSplitOne). */
export function resolveSplitHeaderEntry(
	sectionHeader: string | undefined | null,
): HeaderSplitEntry {
	const entry = resolveHeaderEntry(sectionHeader);
	if (entry.kind === "split") return entry;
	return DefaultSplit;
}

/** Entrée mono pour `top` / `sidebar` / 1 col (fallback HeaderOne). */
export function resolveMonoHeaderEntry(sectionHeader: string | undefined | null): HeaderMonoEntry {
	const entry = resolveHeaderEntry(sectionHeader);
	if (entry.kind === "mono") return entry;
	return DefaultMono;
}

export function HeaderRenderer({ templateConfig }: { templateConfig: TemplateDefaultStyles }) {
	const headerKey = templateConfig?.components?.sectionHeader ?? "HeaderOne";
	const { Component } = resolveMonoHeaderEntry(headerKey);
	return <Component />;
}
