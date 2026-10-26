import type { GetServerSideProps, InferGetServerSidePropsType } from "next";
import Head from "next/head";
import { useCallback, useState } from "react";
import { absolutizeAssetUrls } from "@/features/cv-editor/print/buildPrintCvFormValues";
import { CvPrintDocument } from "@/features/cv-editor/print/CvPrintDocument";
import { getDemoProfile } from "@/features/models-list/demoProfiles";
import { buildDemoCvInput } from "@/features/models-list/demoProfiles/buildDemoCvInput";
import { demoProfileIdForTemplate } from "@/features/models-list/demoProfiles/templateAssociation";
import type { CvFormValues } from "@/services/schemas/cvSave.schema";
import { seedTemplates } from "../../../prisma/seedDatas/cv-template";

type VignettePageProps = {
	formValues: CvFormValues;
	templateName: string;
	profileId: string;
};

/** Origine de la requête (jamais `PDF_PRINT_BASE_URL` : un tunnel périmé casserait la photo). */
function requestOrigin(host: string | undefined): string {
	return `http://${host ?? "localhost:3001"}`;
}

/**
 * Rendu d'un template avec son profil exemple, sans base ni session : sert à générer
 * les vignettes (`npm run thumbnails`). Inactif en production sauf `ENABLE_VIGNETTE_RENDER=1`.
 */
export const getServerSideProps: GetServerSideProps<VignettePageProps> = async (ctx) => {
	if (process.env.NODE_ENV === "production" && process.env.ENABLE_VIGNETTE_RENDER !== "1") {
		return { notFound: true };
	}

	const wanted = typeof ctx.params?.template === "string" ? ctx.params.template.toLowerCase() : "";
	const template = seedTemplates.find((t) => t.name.toLowerCase() === wanted);
	if (!template) return { notFound: true };

	const profileId = demoProfileIdForTemplate(template.name);
	const input = buildDemoCvInput(getDemoProfile(profileId), {
		id: `vignette-${wanted}`,
		...template,
	});

	// GSSP = JSON only : Dates → strings, chemins d'assets (photo) → URL absolues.
	const serializable = JSON.parse(JSON.stringify(input)) as CvFormValues;
	const formValues = absolutizeAssetUrls(serializable, requestOrigin(ctx.req.headers.host));

	return { props: { formValues, templateName: template.name, profileId } };
};

export default function VignettePage({
	formValues,
	templateName,
	profileId,
}: InferGetServerSidePropsType<typeof getServerSideProps>) {
	const [ready, setReady] = useState(false);
	const onReadyChange = useCallback((next: boolean) => setReady(next), []);

	return (
		<>
			<Head>
				<title>Vignette {templateName}</title>
				<meta name="robots" content="noindex, nofollow" />
				{/* Pastille de l'indicateur dev de Next : absente des vignettes */}
				<style>{"nextjs-portal{display:none!important}"}</style>
			</Head>
			<main
				className="cv-print-root mx-auto bg-white text-black"
				data-pdf-ready={ready ? "true" : "false"}
				data-vignette-profile={profileId}
			>
				<CvPrintDocument
					formValues={formValues}
					withLogo={false}
					signatureVariant="minimal"
					onReadyChange={onReadyChange}
				/>
			</main>
		</>
	);
}
