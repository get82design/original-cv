import { useDroppable } from "@dnd-kit/core";
import type { CSSProperties, ReactNode } from "react";
import { decorPadTopPx } from "@/features/cv-editor/utils/cvDecor";
import type { DecorItem } from "@/services/schemas/cvTemplate.schema";
import { type ColumnFg, ColumnFgProvider } from "./ColumnFgContext";
import { CvDecorLayer } from "./decor/CvDecorLayer";

interface ColumnDropZoneProps {
	column: number;
	/** Index de page A4 — rend l’id droppable unique (multi-pages). */
	pageIndex?: number;
	className?: string;
	style?: CSSProperties;
	/** Si défini, les inputs de cette colonne héritent de cette couleur (via useInputCvColor). */
	fg?: ColumnFg | null;
	/** Décors de cette colonne, déjà filtrés pour la page (derrière le contenu, devant le fond). */
	decor?: readonly DecorItem[];
	/** Couleur du CV (ex. `teal-600`), pour les décors en `primaryColor`. */
	primaryColor?: string | null;
	/** Fond de la colonne (valeur CSS) : le pied de sidebar y creuse son arc. */
	columnBg?: string | undefined;
	children: ReactNode;
}

/** Zone droppable d'une colonne (y compris vide) pour le DnD de sections. */
export const ColumnDropZone = ({
	column,
	pageIndex = 0,
	className,
	style,
	fg = null,
	decor = [],
	primaryColor = null,
	columnBg,
	children,
}: ColumnDropZoneProps) => {
	const { setNodeRef, isOver } = useDroppable({
		id: `column-${column}-p${pageIndex}`,
		data: { type: "column", column },
	});
	const padTop = decorPadTopPx(decor);
	const fittedDecor = decor.filter((d) => d.fitContent);
	const freeDecor = decor.filter((d) => !d.fitContent);
	const content = (
		<>
			{/* espace demandé par un décor (`padTop`) : s'ajoute au padding de la colonne sans le remplacer */}
			{padTop > 0 && <div aria-hidden="true" style={{ height: padTop }} />}
			<ColumnFgProvider fg={fg}>{children}</ColumnFgProvider>
		</>
	);

	return (
		<div
			ref={setNodeRef}
			// `relative isolate` seulement avec un décor : la couche (z-index -1) passe devant le fond.
			// `z-[1]` : dans la grille, les colonnes sont peintes dans l'ordre de `order` (la sidebar à droite,
			// `order-2`, passe après la grande colonne). Sans z-index, une colonne à décor serait recouverte par
			// l'autre : le nom d'un header qui déborde sur la sidebar (HeaderSplitNine) y serait coupé.
			className={`${className ?? ""} ${decor.length > 0 ? "relative isolate z-[1]" : ""} ${
				isOver ? "ring-2 ring-gray-300 rounded-lg" : ""
			}`}
			// minHeight (pas height fixe) : laisse le contenu définir la taille pour la mesure / pagination
			style={{ minHeight: "100%", ...style }}
		>
			<CvDecorLayer decor={freeDecor} primaryColor={primaryColor} columnBg={columnBg} />
			{fittedDecor.length > 0 ? (
				// couche à la taille du contenu : toute la largeur de la colonne (son padding = `--page-pad`),
				// du haut de la colonne jusqu'à `padTop` sous la dernière section
				<div className="relative">
					<CvDecorLayer
						decor={fittedDecor}
						primaryColor={primaryColor}
						style={{
							top: 0,
							bottom: -padTop,
							left: "calc(-1 * var(--page-pad))",
							right: "calc(-1 * var(--page-pad))",
						}}
					/>
					{content}
				</div>
			) : (
				content
			)}
		</div>
	);
};
