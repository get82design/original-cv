import { DndContext, DragOverlay } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { ItemGeneralProps } from "@utils/type";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import {
	HEADER_SIDEBAR_ID,
	HEADER_SPLIT_MAIN_ID,
	HEADER_SPLIT_SIDEBAR_ID,
	HEADER_TOP_ID,
	headerMeasureIds,
	resolveTwoColumnHeaderHeights,
} from "@/features/cv-editor/utils/cvHeaderPlacement";
import {
	CV_PAGE_HEIGHT,
	CV_PAGE_PAD_PX,
	CV_SIGNATURE_RESERVE_PX,
	type CvMarge,
	mergeTwoColumnPages,
	packSectionsIntoPages,
	type SectionPart,
	sectionPartKey,
} from "@/features/cv-editor/utils/cvPage";
import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";
import { GetPrimaryColor } from "@/features/cv-editor/utils/utilsCv/color";
import {
	ChangePaddingDocument,
	columnPaddingForHeaderPlacement,
} from "@/features/cv-editor/utils/utilsCv/marge";
import type { HeaderPlacement } from "@/services/schemas/cvTemplate.schema";
import { useCreateCvContext } from "../../context/CreateCvContext";
import {
	resolveMonoHeaderEntry,
	resolveSplitHeaderEntry,
} from "../../template/register/header/HeaderRegister";
import { ColumnDropZone } from "../shared/ColumnDropZone";
import { resolveSidebarFg } from "../shared/ColumnFgContext";
import { CvPageShell } from "../shared/CvPageShell";
import type { SectionItem } from "../shared/SectionCatalog";
import { CvPageLabel, SectionPartFrame } from "../shared/SectionPartFrame";
import { useCvDecor } from "../shared/useCvDecor";
import { useCvPageDnd } from "../shared/useCvPageDnd";
import {
	useCvPageScrollLock,
	useDebouncedHeights,
	useFrozenPackingHeights,
} from "../shared/useCvPageScrollLock";
import { useCvSectionItems } from "../shared/useCvSectionItems";
import { useElementHeights } from "../shared/useElementHeights";
import { useSectionSplits } from "../shared/useSectionSplits";

export interface TwoColumnSideBarProps {
	deleteSection: (item: ItemGeneralProps) => void;
}

export function TwoColumnSideBar({ deleteSection }: TwoColumnSideBarProps) {
	const paddingDoc = ChangePaddingDocument();
	const { setSectionSelected, sectionSelected } = useCreateCvContext();
	const { watch } = useFormContext();
	const sidebarSide = watch(FieldNameLayoutGeneral.sidebarSide) ?? "left";
	const headerPlacement = (watch(FieldNameLayoutGeneral.headerPlacement) ??
		"top") as HeaderPlacement;
	const columnPadding = columnPaddingForHeaderPlacement(paddingDoc, headerPlacement);

	const left = useCvSectionItems(0);
	const right = useCvSectionItems(1);
	const sidebarItems = useMemo(() => [...left].sort((a, b) => a.order - b.order), [left]);
	const mainItems = useMemo(() => [...right].sort((a, b) => a.order - b.order), [right]);
	const sidebarIds = useMemo(() => sidebarItems.map((i) => i.id), [sidebarItems]);
	const mainIds = useMemo(() => mainItems.map((i) => i.id), [mainItems]);
	const sidebarById = useMemo(
		() => new Map<string, SectionItem>(sidebarItems.map((i) => [i.id, i])),
		[sidebarItems],
	);
	const mainById = useMemo(
		() => new Map<string, SectionItem>(mainItems.map((i) => [i.id, i])),
		[mainItems],
	);

	const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
	const activeItem = [...left, ...right].find((i) => i.id === activeSectionId);
	const { sensors, handleDragStart, handleDragEnd, handleDragOver, collisionDetection } =
		useCvPageDnd([left, right], { sidebarColumn: 0 });

	const primaryColor = GetPrimaryColor() ?? "white";
	const accent = watch(FieldNameLayoutGeneral.pageAccent);
	const sidebarTheme = watch(FieldNameLayoutGeneral.sidebarTheme);
	const sidebarBgColor = sidebarTheme?.bgColor;
	const sidebarShadeBgColor = sidebarTheme?.shadeBgColor;
	const sidebarFg = sidebarTheme?.fg;
	const shade = accent?.shade;
	const marge = (watch(FieldNameLayoutGeneral.marge) ?? "md") as CvMarge;
	const pagePad = { sm: "2rem", md: "3rem", lg: "4rem" }[marge];
	const [colorSelected, setColorSelected] = useState<string | null>(null);
	const bandStop = "calc(var(--page-pad) + (100% - 2 * var(--page-pad)) * 0.2 + 0.5rem)";

	const hue = sidebarBgColor === "primaryColor" ? primaryColor.split("-")[0] : sidebarBgColor;
	const cssToken =
		sidebarBgColor && (hue === "black" || hue === "white")
			? hue
			: sidebarBgColor
				? `${hue}${sidebarShadeBgColor ?? ""}`
				: undefined;
	const columnFg = resolveSidebarFg(sidebarFg, sidebarShadeBgColor);
	const cvDecor = useCvDecor();
	const columnBg = cssToken ? `var(--${cssToken})` : undefined;

	const headerKey = watch("layoutGeneral.defaultStyles")?.components?.sectionHeader ?? "HeaderOne";
	const HeaderComponent = resolveMonoHeaderEntry(headerKey).Component;
	const splitHeader = resolveSplitHeaderEntry(headerKey);
	const SplitSidebar = splitHeader.Sidebar;
	const SplitMain = splitHeader.Main;

	const measureIds = useMemo(
		() => [...headerMeasureIds(headerPlacement), ...sidebarIds, ...mainIds],
		[sidebarIds, mainIds, headerPlacement],
	);

	const { heights, setMeasureRef } = useElementHeights(measureIds);
	const stableHeights = useDebouncedHeights(heights);
	const packingHeights = useFrozenPackingHeights(stableHeights, sectionSelected);
	const pagesRef = useRef<HTMLDivElement>(null);
	const splits = useFrozenPackingHeights(useSectionSplits(pagesRef), sectionSelected);

	const padPx = CV_PAGE_PAD_PX[marge] ?? CV_PAGE_PAD_PX.md;
	// Tant qu’un header n’est pas mesuré, budget trop large → pas de page 2 alors que ça déborde.
	const headerHeights = useMemo(
		() => resolveTwoColumnHeaderHeights(headerPlacement, packingHeights),
		[headerPlacement, packingHeights],
	);

	const printChrome = useCvPrintChrome();
	const signatureReservePx =
		printChrome && !printChrome.showSignature ? 0 : CV_SIGNATURE_RESERVE_PX;

	// Espace vertical dispo pour les sections d’une colonne (header top déjà hors flux).
	const columnBodyHeight = Math.max(
		1,
		CV_PAGE_HEIGHT - headerHeights.top - 2 * padPx - signatureReservePx,
	);

	const heightsForPack = useMemo(() => {
		const m = new Map(packingHeights);
		// Tant qu’une section n’est pas mesurée, estimation basse pour déclencher la page 2
		// (sinon h=0 → tout reste page 1 alors que ça déborde visuellement).
		for (const id of [...sidebarIds, ...mainIds]) {
			if ((m.get(id) ?? 0) <= 0) m.set(id, 140);
		}
		return m;
	}, [packingHeights, sidebarIds, mainIds]);

	const sidebarPages = useMemo(
		() =>
			packSectionsIntoPages({
				sectionIds: sidebarIds,
				heights: heightsForPack,
				splits,
				headerHeight: headerHeights.sidebar + cvDecor.sidebarFirstPagePadPx,
				// un décor de bas de sidebar (ex. pied creusé) ne doit jamais recouvrir une section
				contentHeight: columnBodyHeight - cvDecor.sidebarReservePx,
			}),
		[
			sidebarIds,
			heightsForPack,
			splits,
			headerHeights.sidebar,
			columnBodyHeight,
			cvDecor.sidebarReservePx,
			cvDecor.sidebarFirstPagePadPx,
		],
	);

	const mainPages = useMemo(
		() =>
			packSectionsIntoPages({
				sectionIds: mainIds,
				heights: heightsForPack,
				splits,
				headerHeight: headerHeights.main + cvDecor.mainFirstPagePadPx,
				contentHeight: columnBodyHeight - cvDecor.mainReservePx,
			}),
		[
			mainIds,
			heightsForPack,
			splits,
			headerHeights.main,
			columnBodyHeight,
			cvDecor.mainReservePx,
			cvDecor.mainFirstPagePadPx,
		],
	);

	const pages = useMemo(
		() => mergeTwoColumnPages(sidebarPages, mainPages),
		[sidebarPages, mainPages],
	);

	const { lockScrollBeforeSelect } = useCvPageScrollLock();

	const background =
		accent?.type === "leftBand" && colorSelected
			? `linear-gradient(to right, var(--${colorSelected}) ${bandStop}, #fff ${bandStop})`
			: "#fff";

	useEffect(() => {
		if (shade) {
			const color = primaryColor.split("-")[0] + shade;
			setColorSelected(color);
		} else {
			setColorSelected(primaryColor);
		}
	}, [shade, primaryColor]);

	const selectSection = (id: string) => {
		lockScrollBeforeSelect();
		setSectionSelected(id);
	};

	const renderPart = (part: SectionPart, item: SectionItem | undefined, className: string) =>
		item ? (
			<SectionPartFrame
				key={sectionPartKey(part)}
				item={item}
				part={part}
				className={className}
				measureRef={setMeasureRef(item.id)}
				onSelect={() => selectSection(item.id)}
				deleteSection={deleteSection}
			/>
		) : null;

	const allSortableIds = useMemo(() => [...sidebarIds, ...mainIds], [sidebarIds, mainIds]);

	return (
		<DndContext
			sensors={sensors}
			collisionDetection={collisionDetection}
			onDragOver={handleDragOver}
			onDragStart={(e) => {
				handleDragStart(e);
				if (e.active.data.current?.type === "section") {
					setActiveSectionId(String(e.active.id));
				}
			}}
			onDragEnd={(e) => {
				setActiveSectionId(null);
				handleDragEnd(e);
			}}
			onDragCancel={() => setActiveSectionId(null)}
		>
			<SortableContext items={allSortableIds} strategy={verticalListSortingStrategy}>
				<div ref={pagesRef} className="flex flex-col gap-6">
					{pages.map((page, pageIndex) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: index de page A4 stable
						<div key={`cv-page-2col-${pageIndex}`} className="flex flex-col gap-2">
							<CvPageLabel
								pageIndex={pageIndex}
								pageCount={pages.length}
								parts={[...page.sidebar, ...page.main]}
							/>
							<CvPageShell
								pageIndex={pageIndex}
								paddingClass=""
								pagePad={pagePad}
								background={background}
								pageDecor={cvDecor.forPage(pageIndex, pages.length, "page")}
								primaryColor={primaryColor}
							>
								<div className="flex h-full min-h-0 flex-col">
									{pageIndex === 0 && headerPlacement === "top" && (
										// biome-ignore lint/a11y/noStaticElementInteractions: wrapper header : PhotoField déjà en bouton
										// biome-ignore lint/a11y/useKeyWithClickEvents: sélection de section header
										<div
											ref={setMeasureRef(HEADER_TOP_ID)}
											onClick={() => selectSection("header")}
											className={`w-full shrink-0 ${paddingDoc} pb-0`}
										>
											{HeaderComponent && <HeaderComponent />}
										</div>
									)}

									<div className="sections-container grid min-h-0 w-full flex-1 grid-cols-8 gap-6">
										<ColumnDropZone
											column={0}
											pageIndex={pageIndex}
											className={`relative col-span-3 ${
												sidebarSide === "right" ? "order-2" : "order-1"
											} ${columnPadding}`}
											fg={columnFg}
											decor={cvDecor.forPage(pageIndex, pages.length, "sidebar")}
											primaryColor={primaryColor}
											columnBg={columnBg}
											style={{
												backgroundColor: cssToken ? `var(--${cssToken})` : undefined,
											}}
										>
											{pageIndex === 0 && headerPlacement === "sidebar" && (
												// biome-ignore lint/a11y/noStaticElementInteractions: wrapper header : PhotoField déjà en bouton
												// biome-ignore lint/a11y/useKeyWithClickEvents: sélection de section header
												<div
													ref={setMeasureRef(HEADER_SIDEBAR_ID)}
													onClick={() => selectSection("header")}
													className="w-full"
												>
													{HeaderComponent && <HeaderComponent />}
												</div>
											)}
											{pageIndex === 0 && headerPlacement === "split" && (
												// biome-ignore lint/a11y/noStaticElementInteractions: wrapper header : PhotoField déjà en bouton
												// biome-ignore lint/a11y/useKeyWithClickEvents: sélection de section header
												<div
													ref={setMeasureRef(HEADER_SPLIT_SIDEBAR_ID)}
													onClick={() => selectSection("header")}
													className="w-full"
												>
													<SplitSidebar />
												</div>
											)}
											{page.sidebar.map((part) =>
												renderPart(part, sidebarById.get(part.id), "sections-container-left"),
											)}
										</ColumnDropZone>

										<ColumnDropZone
											column={1}
											decor={cvDecor.forPage(pageIndex, pages.length, "main")}
											primaryColor={primaryColor}
											pageIndex={pageIndex}
											className={`col-span-5 ${
												sidebarSide === "right" ? "order-1 pr-0" : "order-2 pl-0"
											} ${columnPadding}`}
										>
											{pageIndex === 0 && headerPlacement === "split" && (
												// biome-ignore lint/a11y/noStaticElementInteractions: wrapper header : enfants déjà interactifs
												// biome-ignore lint/a11y/useKeyWithClickEvents: sélection de section header
												<div
													ref={setMeasureRef(HEADER_SPLIT_MAIN_ID)}
													onClick={() => selectSection("header")}
													className="w-full"
												>
													<SplitMain />
												</div>
											)}
											{page.main.map((part) =>
												renderPart(part, mainById.get(part.id), "sections-container-right"),
											)}
										</ColumnDropZone>
									</div>
								</div>
							</CvPageShell>
						</div>
					))}
				</div>
			</SortableContext>

			<DragOverlay>
				{activeItem ? (
					<div className="opacity-90 bg-white shadow-lg">
						<activeItem.content />
					</div>
				) : null}
			</DragOverlay>
		</DndContext>
	);
}
