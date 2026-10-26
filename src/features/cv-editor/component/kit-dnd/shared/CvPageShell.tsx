import type { CSSProperties, ReactNode } from "react";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import { isFrontDecor } from "@/features/cv-editor/utils/cvDecor";
import { CV_PAGE_HEIGHT, CV_PAGE_WIDTH } from "@/features/cv-editor/utils/cvPage";
import type { DecorItem } from "@/services/schemas/cvTemplate.schema";
import { CvSignature } from "../../brand/CvSignature";
import { CvDecorLayer } from "./decor/CvDecorLayer";

interface CvPageShellProps {
	children: ReactNode;
	/** Index 0-based — data-cv-page + classe pour capture. */
	pageIndex: number;
	paddingClass: string;
	pagePad: string;
	background: string;
	className?: string;
	style?: CSSProperties;
	/** Override local ; sinon contexte print (défaut true). */
	showSignature?: boolean;
	/** Décors de zone « page » déjà filtrés pour cette page (sous les fonds de colonne). */
	pageDecor?: readonly DecorItem[];
	/** Couleur du CV (ex. `teal-600`), pour les décors en `primaryColor`. */
	primaryColor?: string | null;
}

/** Cadre A4 partagé : chrome (fond, accent, signature) + zone contenu. */
export function CvPageShell({
	children,
	pageIndex,
	paddingClass,
	pagePad,
	background,
	className = "",
	style,
	showSignature: showSignatureProp,
	pageDecor = [],
	primaryColor = null,
}: CvPageShellProps) {
	const printChrome = useCvPrintChrome();
	const showSignature = showSignatureProp ?? printChrome?.showSignature ?? true;

	return (
		<div
			// `isolate` seulement avec un décor : la couche (z-index -1) passe devant le fond de la page.
			className={`cv-page-document shadow-lg relative bg-white [overflow-anchor:none] ${
				pageDecor.length > 0 ? "isolate" : ""
			} ${paddingClass} ${className}`}
			data-cv-page={pageIndex}
			style={{
				width: CV_PAGE_WIDTH,
				height: CV_PAGE_HEIGHT,
				["--page-pad" as string]: pagePad,
				background,
				...style,
			}}
		>
			<CvDecorLayer decor={pageDecor.filter((d) => !isFrontDecor(d))} primaryColor={primaryColor} />
			<CvDecorLayer
				front
				decor={pageDecor.filter((d) => isFrontDecor(d))}
				primaryColor={primaryColor}
			/>
			{showSignature ? <CvSignature /> : null}
			{children}
		</div>
	);
}
