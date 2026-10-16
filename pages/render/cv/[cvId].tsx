import type { GetServerSideProps, InferGetServerSidePropsType } from "next";
import Head from "next/head";
import { useCallback, useState } from "react";
import {
	buildGuestPrintCvFormValues,
	buildPrintCvFormValues,
	resolvePrintOrigin,
} from "@/features/cv-editor/print/buildPrintCvFormValues";
import { CvPrintDocument } from "@/features/cv-editor/print/CvPrintDocument";
import type { CvSignatureVariantId } from "@/features/cv-editor/utils/cvSignatureVariants";
import { verifyPdfPrintToken } from "@/services/pdf/pdfPrintToken";
import type { CvFormValues } from "@/services/schemas/cvSave.schema";

type PrintPageProps = {
	formValues: CvFormValues;
	title: string;
	withLogo: boolean;
	signatureVariant: CvSignatureVariantId;
};

export const getServerSideProps: GetServerSideProps<PrintPageProps> = async (ctx) => {
	const cvId = typeof ctx.params?.cvId === "string" ? ctx.params.cvId : "";
	const token = typeof ctx.query.token === "string" ? ctx.query.token : "";

	if (!cvId || !token) {
		return { notFound: true };
	}

	let payload: ReturnType<typeof verifyPdfPrintToken>;
	try {
		payload = verifyPdfPrintToken(token);
	} catch {
		return { notFound: true };
	}

	if (payload.cvId !== cvId) {
		return { notFound: true };
	}

	const printOrigin = resolvePrintOrigin(ctx.req);

	let formValues: CvFormValues;
	try {
		formValues = payload.guest
			? await buildGuestPrintCvFormValues({ purchaseId: cvId, printOrigin })
			: await buildPrintCvFormValues({
					cvId,
					userId: payload.userId,
					printOrigin,
				});
	} catch {
		return { notFound: true };
	}

	const title = formValues.datas?.header?.title?.trim() || formValues.title?.trim() || "CV";

	return {
		props: {
			formValues,
			title,
			withLogo: payload.logo === 1,
			signatureVariant: payload.signature ?? "minimal",
		},
	};
};

/**
 * Page print A4 pour Browserless — rendu layouts éditeur (hors session, token HMAC).
 */
export default function CvPrintPage({
	formValues,
	title,
	withLogo,
	signatureVariant,
}: InferGetServerSidePropsType<typeof getServerSideProps>) {
	const [ready, setReady] = useState(false);
	const onReadyChange = useCallback((next: boolean) => {
		setReady(next);
	}, []);

	return (
		<>
			<Head>
				<title>{title} — PDF</title>
				<meta name="robots" content="noindex, nofollow" />
			</Head>
			<main
				className="cv-print-root mx-auto bg-white text-black"
				data-pdf-ready={ready ? "true" : "false"}
				data-signature-variant={signatureVariant}
				data-with-logo={withLogo ? "1" : "0"}
			>
				<CvPrintDocument
					formValues={formValues}
					withLogo={withLogo}
					signatureVariant={signatureVariant}
					onReadyChange={onReadyChange}
				/>
			</main>
		</>
	);
}
