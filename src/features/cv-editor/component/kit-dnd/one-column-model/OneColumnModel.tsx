import { DndContext } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { ItemGeneralProps } from "@utils/type";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import {
	CV_SIGNATURE_RESERVE_PX,
	type CvMarge,
	type SectionPart,
	cvPageContentHeight,
	packSectionsIntoPages,
	sectionPartKey,
} from "@/features/cv-editor/utils/cvPage";
import { GetPrimaryColor } from "@/features/cv-editor/utils/utilsCv/color";
import { ChangePaddingDocument } from "@/features/cv-editor/utils/utilsCv/marge";
import { useCreateCvContext } from "../../context/CreateCvContext";
import { resolveMonoHeaderEntry } from "../../template/register/header/HeaderRegister";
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
	const pagesRef = useRef<HTMLDivElement>(null);
	const splits = useFrozenPackingHeights(useSectionSplits(pagesRef), sectionSelected);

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
				splits,
				headerHeight,
				contentHeight,
			}),
		[sectionIds, packingHeights, splits, headerHeight, contentHeight],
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

	const renderPart = (part: SectionPart) => {
		const item = itemsById.get(part.id);
		return item ? (
			<SectionPartFrame
				key={sectionPartKey(part)}
				item={item}
				part={part}
				className="sections-container w-full"
				measureRef={setMeasureRef(item.id)}
				onSelect={() => selectSection(item.id)}
				deleteSection={deleteSection}
			/>
		) : null;
	};

	return (
		<DndContext
			sensors={sensors}
			collisionDetection={collisionDetection}
			onDragStart={handleDragStart}
			onDragEnd={handleDragEnd}
			onDragOver={handleDragOver}
		>
			<SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
				<div ref={pagesRef} className="flex flex-col gap-6">
					{pages.map((parts, pageIndex) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: <index de page A4 stable>
						<div key={`cv-page-${pageIndex}`} className="flex flex-col gap-2">
							<CvPageLabel pageIndex={pageIndex} pageCount={pages.length} parts={parts} />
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
								{parts.map(renderPart)}
							</CvPageShell>
						</div>
					))}
				</div>
			</SortableContext>
		</DndContext>
	);
};
