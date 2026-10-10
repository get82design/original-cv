import type { CSSProperties, ReactNode } from "react";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import { CV_PAGE_HEIGHT, CV_PAGE_WIDTH } from "@/features/cv-editor/utils/cvPage";
import { CvSignature } from "../../brand/CvSignature";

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
}: CvPageShellProps) {
	const printChrome = useCvPrintChrome();
	const showSignature = showSignatureProp ?? printChrome?.showSignature ?? true;

	return (
		<div
			className={`cv-page-document shadow-lg relative bg-white [overflow-anchor:none] ${paddingClass} ${className}`}
			data-cv-page={pageIndex}
			style={{
				width: CV_PAGE_WIDTH,
				height: CV_PAGE_HEIGHT,
				["--page-pad" as string]: pagePad,
				background,
				...style,
			}}
		>
			{showSignature ? <CvSignature /> : null}
			{children}
		</div>
	);
}
