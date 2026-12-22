import { DndContext } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { ItemGeneralProps } from "@utils/type";
import { useEffect, useMemo, useState } from "react";
import { useFormContext } from "react-hook-form";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import {
	CV_SIGNATURE_RESERVE_PX,
	type CvMarge,
	cvPageContentHeight,
	packSectionsIntoPages,
} from "@/features/cv-editor/utils/cvPage";
import { GetPrimaryColor } from "@/features/cv-editor/utils/utilsCv/color";
import { ChangePaddingDocument } from "@/features/cv-editor/utils/utilsCv/marge";
import { useCreateCvContext } from "../../context/CreateCvContext";
import { resolveMonoHeaderEntry } from "../../template/register/header/HeaderRegister";
import { CvPageShell } from "../shared/CvPageShell";
import type { SectionItem } from "../shared/SectionCatalog";
import { SectionSortableContext } from "../shared/SectionSortableContext";
import { useCvDecor } from "../shared/useCvDecor";
import { useCvPageDnd } from "../shared/useCvPageDnd";
import {
	useCvPageScrollLock,
	useDebouncedHeights,
	useFrozenPackingHeights,
} from "../shared/useCvPageScrollLock";
import { useCvSectionItems } from "../shared/useCvSectionItems";
import { useElementHeights } from "../shared/useElementHeights";

const HEADER_MEASURE_ID = "__cv_header__";

export interface OneColumnModelProps {
	deleteSection: (item: ItemGeneralProps) => void;
}

export const OneColumnModel = ({ deleteSection }: OneColumnModelProps) => {
	const paddingDoc = ChangePaddingDocument();
	const { setSectionSelected, sectionSelected } = useCreateCvContext();
	const { watch } = useFormContext();

	const itemUse = useCvSectionItems(0);
	const sortedItems = useMemo(() => [...itemUse].sort((a, b) => a.order - b.order), [itemUse]);
	const sectionIds = useMemo(() => sortedItems.map((i) => i.id), [sortedItems]);
	const itemsById = useMemo(
		() => new Map<string, SectionItem>(sortedItems.map((i) => [i.id, i])),
		[sortedItems],
	);

	const { sensors, handleDragStart, handleDragEnd, handleDragOver, collisionDetection } =
		useCvPageDnd([itemUse]);

	const primaryColor = GetPrimaryColor() ?? "white";
	// 1 colonne : seuls les décors de zone « page » ont un sens (pas de sidebar ni de main).
	const cvDecor = useCvDecor();
	const accent = watch("layoutGeneral.layout.pageAccent");
	const shade = accent?.shade;
	const marge = (watch("layoutGeneral.layout.marge") ?? "md") as CvMarge;
	const pagePad = { sm: "2rem", md: "3rem", lg: "4rem" }[marge];
	const [colorSelected, setColorSelected] = useState<string | null>(null);
	const bandStop = "calc(var(--page-pad) + (100% - 2 * var(--page-pad)) * 0.2 + 0.5rem)";

	const headerKey = watch("layoutGeneral.defaultStyles")?.components?.sectionHeader ?? "HeaderOne";
	const HeaderComponent = resolveMonoHeaderEntry(headerKey).Component;

	const measureIds = useMemo(() => [HEADER_MEASURE_ID, ...sectionIds], [sectionIds]);
	const { heights, setMeasureRef } = useElementHeights(measureIds);
	const stableHeights = useDebouncedHeights(heights);
	const packingHeights = useFrozenPackingHeights(stableHeights, sectionSelected);

	const printChrome = useCvPrintChrome();
	const signatureReservePx =
		printChrome && !printChrome.showSignature ? 0 : CV_SIGNATURE_RESERVE_PX;
	const contentHeight = cvPageContentHeight(marge, { signatureReservePx });
	const headerHeight = packingHeights.get(HEADER_MEASURE_ID) ?? 0;

	const pages = useMemo(
		() =>
			packSectionsIntoPages({
				sectionIds,
				heights: packingHeights,
				headerHeight,
				contentHeight,
			}),
		[sectionIds, packingHeights, headerHeight, contentHeight],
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

	const renderSection = (item: SectionItem) => (
		// biome-ignore lint/a11y/noStaticElementInteractions: <wrapper de section : enfants déjà interactifs>
		// biome-ignore lint/a11y/useKeyWithClickEvents: <sélection de section>
		<div
			key={item.id}
			ref={setMeasureRef(item.id)}
			className="sections-container w-full flow-root"
			onClick={() => selectSection(item.id)}
		>
			<SectionSortableContext
				item={item}
				deleteSection={deleteSection}
				sectionMenu={item.sectionMenu}
			/>
		</div>
	);

	return (
		<DndContext
			sensors={sensors}
			collisionDetection={collisionDetection}
			onDragStart={handleDragStart}
			onDragEnd={handleDragEnd}
			onDragOver={handleDragOver}
		>
			<SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
				<div className="flex flex-col gap-6">
					{pages.map((pageSectionIds, pageIndex) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: <index de page A4 stable>
						<div key={`cv-page-${pageIndex}`} className="flex flex-col gap-2">
							{pages.length > 1 && (
								<p data-cv-page-label className="text-xs text-muted-color m-0 px-1">
									Page {pageIndex + 1} / {pages.length}
								</p>
							)}
							<CvPageShell
								pageIndex={pageIndex}
								paddingClass={paddingDoc}
								pagePad={pagePad}
								background={background}
								pageDecor={cvDecor.forPage(pageIndex, pages.length, "page")}
								primaryColor={primaryColor}
							>
								{pageIndex === 0 && (
									// biome-ignore lint/a11y/noStaticElementInteractions: wrapper header : PhotoField déjà en bouton
									// biome-ignore lint/a11y/useKeyWithClickEvents: sélection de section header
									<div
										ref={setMeasureRef(HEADER_MEASURE_ID)}
										onClick={() => selectSection("header")}
										className="w-full"
									>
										{HeaderComponent && <HeaderComponent />}
									</div>
								)}
								{pageSectionIds.map((id) => {
									const item = itemsById.get(id);
									return item ? renderSection(item) : null;
								})}
							</CvPageShell>
						</div>
					))}
				</div>
			</SortableContext>
		</DndContext>
	);
};
