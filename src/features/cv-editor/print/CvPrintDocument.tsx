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

const READY_STABLE_MS = 400;
/** Au-delà, on imprime même si la mise en page bouge encore. */
const READY_MAX_MS = 6000;

/** Pages et morceaux de sections affichés, avec leur hauteur. Vide tant qu’il n’y a pas de page. */
function pagesSignature(): string {
	const pages = [...document.querySelectorAll(".cv-print-root .cv-page-document")];
	return pages
		.map((page) =>
			[...page.querySelectorAll<HTMLElement>("[data-cv-part]")]
				.map((el) => `${el.dataset.cvPart}@${el.dataset.cvPartFrom}:${el.offsetHeight}`)
				.join(","),
		)
		.map((parts, index) => `${index}[${parts}]`)
		.join("|");
}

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

			let last = "";
			let stableSince = Date.now();
			const deadline = Date.now() + READY_MAX_MS;
			// Les pages se recalculent en plusieurs passes (mesure, coupure, mesure de la suite)
			const waitStable = () => {
				const now = Date.now();
				const layout = pagesSignature();
				if (layout !== last) {
					last = layout;
					stableSince = now;
				}
				const stable = layout !== "" && now - stableSince >= READY_STABLE_MS;
				if (!stable && (layout === "" || now < deadline)) {
					timer = window.setTimeout(waitStable, 80);
					return;
				}
				requestAnimationFrame(() => {
					requestAnimationFrame(() => {
						if (!cancelled) onReadyChange?.(true);
					});
				});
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
