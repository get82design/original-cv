import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { CV_PAGE_HEIGHT, CV_PAGE_WIDTH } from "@/features/cv-editor/utils/cvPage";
import type { CvSignatureVariantId } from "@/features/cv-editor/utils/cvSignatureVariants";
import { getCvTypographyVars } from "@/features/cv-editor/utils/utilsCv/font";
import type { CvFormValues } from "@/services/schemas/cvSave.schema";
import { CreateCvProvider } from "../component/context/CreateCvContext";
import { CvSignatureVariantProvider } from "../component/context/CvSignatureVariantContext";
import { ModelAndColorProvider } from "../component/context/ModelAndColorContext";
import { OneColumnModel } from "../component/kit-dnd/one-column-model/OneColumnModel";
import { PageLayoutRegister } from "../component/kit-dnd/register/PageLayoutRegister";
import { CvPrintChromeProvider } from "./CvPrintChromeContext";

type CvPrintDocumentProps = {
	formValues: CvFormValues;
	withLogo: boolean;
	signatureVariant: CvSignatureVariantId;
	/** Notifie le parent quand fonts + pagination sont stables. */
	onReadyChange?: (ready: boolean) => void;
};

const READY_STABLE_MS = 280;

function CvPrintInner({
	formValues,
	withLogo,
	signatureVariant,
	onReadyChange,
}: CvPrintDocumentProps) {
	const methods = useForm<CvFormValues>({
		defaultValues: formValues,
	});
	const pageLayoutKey =
		methods.watch("layoutGeneral.defaultStyles.components.pageLayout") ?? "OneColumnModel";
	// Même chemin que CvEditor
	const typographyRaw = methods.watch("layoutGeneral.layout.typography");
	const typography =
		typographyRaw && typeof typographyRaw === "object"
			? (typographyRaw as Parameters<typeof getCvTypographyVars>[0])
			: undefined;
	const PageLayout = PageLayoutRegister[String(pageLayoutKey)] ?? OneColumnModel;

	useEffect(() => {
		let cancelled = false;
		let timer: number | null = null;

		const markReady = async () => {
			try {
				if (document.fonts?.ready) {
					await document.fonts.ready;
				}
			} catch {
				// ignore
			}
			if (cancelled) return;

			const waitStable = () => {
				const pages = document.querySelectorAll(".cv-print-root .cv-page-document").length;
				if (pages < 1) {
					timer = window.setTimeout(waitStable, 80);
					return;
				}
				// Debounce hauteurs (~120 ms) + marge
				timer = window.setTimeout(() => {
					requestAnimationFrame(() => {
						requestAnimationFrame(() => {
							if (!cancelled) onReadyChange?.(true);
						});
					});
				}, READY_STABLE_MS);
			};
			waitStable();
		};

		onReadyChange?.(false);
		void markReady();
		return () => {
			cancelled = true;
			if (timer != null) window.clearTimeout(timer);
		};
	}, [onReadyChange]);

	return (
		<FormProvider {...methods}>
			<CreateCvProvider>
				<CvPrintChromeProvider showSignature={withLogo}>
					<CvSignatureVariantProvider initialVariant={signatureVariant} showMention={withLogo}>
						<div
							className="cv-root pointer-events-none select-text"
							style={{
								...getCvTypographyVars(typography),
								fontFamily: "var(--cv-font-body)",
								width: CV_PAGE_WIDTH,
							}}
						>
							<PageLayout deleteSection={() => {}} />
						</div>
					</CvSignatureVariantProvider>
				</CvPrintChromeProvider>
			</CreateCvProvider>
		</FormProvider>
	);
}

/**
 * Rendu A4 print pour Browserless — même PageLayout que l’éditeur, sans dock.
 */
export const CvPrintDocument = (props: CvPrintDocumentProps) => (
	<ModelAndColorProvider>
		<CvPrintInner {...props} />
	</ModelAndColorProvider>
);

/** Hook utilitaire si le parent gère data-pdf-ready. */
export function usePrintDocumentReady() {
	const [ready, setReady] = useState(false);
	return { ready, setReady };
}

// hauteur page utilisée pour minHeight du root print
export const CV_PRINT_PAGE_MIN_HEIGHT = CV_PAGE_HEIGHT;
