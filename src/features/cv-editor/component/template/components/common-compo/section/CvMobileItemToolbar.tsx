import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { MdArrowDownward, MdArrowUpward, MdDelete } from "react-icons/md";
import { commitCvFormHistory } from "@/features/cv-editor/utils/cvFormHistoryCommit";
import { moveItemInList } from "@/features/cv-editor/utils/cvSectionMove";
import { scrollIntoVisibleArea } from "@/features/cv-editor/utils/scrollIntoVisibleArea";
import { CV_TOOLBAR_ICON_SIZE, cvToolbarIconBtnClass } from "./ToolbarOptionsButton";

const disabledClass = "disabled:opacity-30 disabled:cursor-default";

interface CvMobileItemToolbarProps {
	clientKey: string;
	/** Chemin RHF de la liste contenant l'élément (FieldNameX.content, skills du groupe…). */
	path: string;
	toolbarExtra?: ReactNode;
	onDelete?: (() => void) | undefined;
}

/** Mobile (< md) : barre d'outils de l'élément sélectionné, affichée dans le panneau sous le CV. */
export function CvMobileItemToolbar({
	clientKey,
	path,
	toolbarExtra,
	onDelete,
}: CvMobileItemToolbarProps) {
	const { watch, setValue, getValues } = useFormContext();
	const list = (watch(path) ?? []) as Array<{ clientKey: string; order?: number }>;
	const index = list.findIndex((item) => item.clientKey === clientKey);

	const move = (direction: -1 | 1) => {
		const current = (getValues(path) ?? []) as Array<{ clientKey: string; order?: number }>;
		const next = moveItemInList(current, clientKey, direction);
		if (!next) return;
		commitCvFormHistory();
		setValue(path, next, { shouldDirty: true });
		window.setTimeout(() => scrollIntoVisibleArea(`[data-cv-item-key="${clientKey}"]`), 200);
	};

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: le panneau est téléporté sous le CV, on évite de re-sélectionner via le parent React
		// biome-ignore lint/a11y/useKeyWithClickEvents: idem
		<div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
			<span className="w-16 shrink-0 text-xs font-semibold">Élément</span>
			<button
				type="button"
				className={`${cvToolbarIconBtnClass} ${disabledClass}`}
				aria-label="Monter l'élément"
				disabled={index <= 0}
				onClick={() => move(-1)}
			>
				<MdArrowUpward size={CV_TOOLBAR_ICON_SIZE} />
			</button>
			<button
				type="button"
				className={`${cvToolbarIconBtnClass} ${disabledClass}`}
				aria-label="Descendre l'élément"
				disabled={index < 0 || index >= list.length - 1}
				onClick={() => move(1)}
			>
				<MdArrowDownward size={CV_TOOLBAR_ICON_SIZE} />
			</button>
			{toolbarExtra ? (
				<>
					<span className="w-px self-stretch bg-gray-200 dark:bg-gray-600" />
					{toolbarExtra}
				</>
			) : null}
			{onDelete ? (
				<>
					<span className="w-px self-stretch bg-gray-200 dark:bg-gray-600" />
					<button
						type="button"
						className={cvToolbarIconBtnClass}
						aria-label="Supprimer l'élément"
						onClick={onDelete}
					>
						<MdDelete size={CV_TOOLBAR_ICON_SIZE} style={{ color: "var(--red-500)" }} />
					</button>
				</>
			) : null}
		</div>
	);
}
