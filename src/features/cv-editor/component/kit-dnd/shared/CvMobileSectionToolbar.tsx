import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import {
	MdArrowBack,
	MdArrowDownward,
	MdArrowForward,
	MdArrowUpward,
	MdCloudDownload,
	MdDelete,
} from "react-icons/md";
import { commitCvFormHistory } from "@/features/cv-editor/utils/cvFormHistoryCommit";
import {
	canMoveSectionToColumn,
	moveSectionToColumn,
	moveSectionWithinColumn,
	sectionIdToType,
} from "@/features/cv-editor/utils/cvSectionMove";
import { PAGE_LAYOUT_FIELD } from "@/features/cv-editor/utils/isModuleInSidebar";
import { scrollIntoVisibleArea } from "@/features/cv-editor/utils/scrollIntoVisibleArea";
import type { CvModulesInput } from "@/services/schemas/cvSave.schema";
import {
	CV_TOOLBAR_ICON_SIZE,
	cvToolbarIconBtnClass,
} from "../../template/components/common-compo/section/ToolbarOptionsButton";
import { useCvSectionItems } from "./useCvSectionItems";

const disabledClass = "disabled:opacity-30 disabled:cursor-default";

interface CvMobileSectionToolbarProps {
	/** id de section ("section-experience"). */
	sectionId: string;
	sectionMenu?: ReactNode;
	onFetchFromProfile: () => void;
	onDelete: () => void;
}

/**
 * Mobile (< md) : barre d'outils de la section sélectionnée, affichée dans le panneau sous le CV.
 * Flèches ↑ ↓ dans la colonne, ← → entre colonnes (mêmes règles que le glisser-déposer).
 */
export function CvMobileSectionToolbar({
	sectionId,
	sectionMenu,
	onFetchFromProfile,
	onDelete,
}: CvMobileSectionToolbarProps) {
	const { watch, setValue, getValues } = useFormContext();
	const left = useCvSectionItems(0);
	const right = useCvSectionItems(1);
	const pageLayout = watch(PAGE_LAYOUT_FIELD) as string | undefined;

	const twoColumns = pageLayout === "TwoColumnSideBar" || pageLayout === "TwoColumnCenter";
	const sidebarColumns = pageLayout === "TwoColumnSideBar" ? [0] : [];
	const columnsTypes = [left, right].map((items) => items.map((item) => sectionIdToType(item.id)));

	const type = sectionIdToType(sectionId);
	const column = columnsTypes.findIndex((types) => types.includes(type));
	const types = columnsTypes[column] ?? [];
	const index = types.indexOf(type);

	const apply = (next: CvModulesInput[] | null) => {
		if (!next) return;
		commitCvFormHistory();
		setValue("modules", next, { shouldDirty: true });
		// Laisse le temps de reclasser les pages, puis ne scrolle que si la section sort de l'écran.
		window.setTimeout(() => scrollIntoVisibleArea(`[data-section-id="${sectionId}"]`), 200);
	};

	const modules = () => getValues("modules") as CvModulesInput[];
	const moveVertical = (direction: -1 | 1) =>
		apply(moveSectionWithinColumn(modules(), columnsTypes, type, direction));
	const moveToColumn = (target: number) =>
		apply(moveSectionToColumn(modules(), columnsTypes, type, target, sidebarColumns));

	const canGoLeft = twoColumns && column === 1 && canMoveSectionToColumn(type, 0, sidebarColumns);
	const canGoRight = twoColumns && column === 0 && canMoveSectionToColumn(type, 1, sidebarColumns);

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: le panneau est téléporté sous le CV, on évite de re-sélectionner via le parent React
		// biome-ignore lint/a11y/useKeyWithClickEvents: idem
		<div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
			<span className="w-16 shrink-0 text-xs font-semibold">Section</span>
			<button
				type="button"
				className={`${cvToolbarIconBtnClass} ${disabledClass}`}
				aria-label="Monter la section"
				disabled={index <= 0}
				onClick={() => moveVertical(-1)}
			>
				<MdArrowUpward size={CV_TOOLBAR_ICON_SIZE} />
			</button>
			<button
				type="button"
				className={`${cvToolbarIconBtnClass} ${disabledClass}`}
				aria-label="Descendre la section"
				disabled={index < 0 || index >= types.length - 1}
				onClick={() => moveVertical(1)}
			>
				<MdArrowDownward size={CV_TOOLBAR_ICON_SIZE} />
			</button>
			{twoColumns ? (
				<>
					<button
						type="button"
						className={`${cvToolbarIconBtnClass} ${disabledClass}`}
						aria-label="Passer la section dans la colonne de gauche"
						disabled={!canGoLeft}
						onClick={() => moveToColumn(0)}
					>
						<MdArrowBack size={CV_TOOLBAR_ICON_SIZE} />
					</button>
					<button
						type="button"
						className={`${cvToolbarIconBtnClass} ${disabledClass}`}
						aria-label="Passer la section dans la colonne de droite"
						disabled={!canGoRight}
						onClick={() => moveToColumn(1)}
					>
						<MdArrowForward size={CV_TOOLBAR_ICON_SIZE} />
					</button>
				</>
			) : null}
			{sectionMenu ? (
				<>
					<span className="w-px self-stretch bg-gray-200 dark:bg-gray-600" />
					{sectionMenu}
				</>
			) : null}
			<span className="w-px self-stretch bg-gray-200 dark:bg-gray-600" />
			<button
				type="button"
				className={cvToolbarIconBtnClass}
				aria-label="Récupérer les données"
				onClick={onFetchFromProfile}
			>
				<MdCloudDownload size={CV_TOOLBAR_ICON_SIZE} />
			</button>
			<button
				type="button"
				className={cvToolbarIconBtnClass}
				aria-label="Supprimer la section"
				onClick={onDelete}
			>
				<MdDelete size={CV_TOOLBAR_ICON_SIZE} style={{ color: "var(--red-500)" }} />
			</button>
		</div>
	);
}
