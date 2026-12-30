import type { ItemGeneralProps } from "@utils/type";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import type { SectionPart } from "@/features/cv-editor/utils/cvPage";
import type { SectionItem } from "./SectionCatalog";
import { SectionPartProvider } from "./SectionPartContext";
import { SectionSortableContext } from "./SectionSortableContext";
import { SECTION_PART_ATTR, SECTION_PART_FROM_ATTR } from "./useSectionSplits";

interface SectionPartFrameProps {
	item: SectionItem;
	part: SectionPart;
	className: string;
	/** Mesure de la section entière, portée par son premier morceau. */
	measureRef: (el: HTMLElement | null) => void;
	onSelect: () => void;
	deleteSection: (item: ItemGeneralProps) => void;
}

/** Section, ou morceau de section quand elle continue sur la page suivante. */
export function SectionPartFrame({
	item,
	part,
	className,
	measureRef,
	onSelect,
	deleteSection,
}: SectionPartFrameProps) {
	const isContinuation = part.from > 0;
	const Content = item.content;
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: wrapper de section : enfants déjà interactifs
		// biome-ignore lint/a11y/useKeyWithClickEvents: sélection de section
		<div
			{...(isContinuation ? {} : { ref: measureRef })}
			{...{ [SECTION_PART_ATTR]: item.id, [SECTION_PART_FROM_ATTR]: part.from }}
			className={`flow-root ${className}`}
			onClick={onSelect}
		>
			<SectionPartProvider from={part.from} to={part.to}>
				{isContinuation ? (
					// Barre d’outils et glisser-déposer de la section : sur son premier morceau seulement
					<div className="section-card relative">{Content && <Content />}</div>
				) : (
					<SectionSortableContext
						item={item}
						deleteSection={deleteSection}
						sectionMenu={item.sectionMenu}
					/>
				)}
			</SectionPartProvider>
		</div>
	);
}

/** Libellé « Page x / y » et alerte si un contenu dépasse la page (éditeur seulement). */
export function CvPageLabel({
	pageIndex,
	pageCount,
	parts,
}: {
	pageIndex: number;
	pageCount: number;
	parts: readonly SectionPart[];
}) {
	const isPrint = useCvPrintChrome() != null;
	const overflow = !isPrint && parts.some((part) => part.overflow);
	return (
		<>
			{pageCount > 1 && (
				<p data-cv-page-label className="text-xs text-muted-color m-0 px-1">
					Page {pageIndex + 1} / {pageCount}
				</p>
			)}
			{overflow && (
				<p data-cv-page-label role="alert" className="text-sm text-orange-500 m-0 px-1">
					Un contenu est plus haut que cette page : la fin risque d’être coupée dans le PDF.
					Raccourcissez-le ou répartissez-le en plusieurs éléments.
				</p>
			)}
		</>
	);
}
