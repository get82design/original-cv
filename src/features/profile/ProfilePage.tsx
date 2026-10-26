import { trpc } from "@utils/trpc";
import { useMediaQuery } from "@utils/useWindowWidth";
import { useSession } from "next-auth/react";
import { Toast } from "primereact/toast";
import { useMemo, useRef, useState } from "react";
import { DialogAssistantIa } from "@/components/dialog/DialogAssistantIa";
import { DialogBuyCredits } from "@/components/dialog/DialogBuyCredits";
import { DialogDownloadCv } from "@/components/dialog/DialogDownloadCv";
import {
	DialogRecentDownloadWarn,
	type PendingDownloadKind,
} from "@/components/dialog/DialogRecentDownloadWarn";
import { TitleAppOne } from "@/components/title/TitleAppOne";
import { getClientErrorMessage } from "@/utils/clientError";
import { useTemplateUnlockCheckout } from "../billing/useTemplateUnlockCheckout";
import {
	downloadVariantFromMode,
	waitForPdfJobAndDownload,
} from "../cv-editor/utils/downloadPdfFromJob";
import { isTemplateLocked } from "../cv-editor/utils/isTemplateLocked";
import { CompoPage, type CV } from "./CompoPage";
import { ProfileCreditPacks } from "./compo/ProfileCreditPacks";
import { ProfileCvsCard } from "./compo/ProfileCvsCard";
import { ProfileDangerZone } from "./compo/ProfileDangerZone";
import { ProfilePreferences } from "./compo/ProfilePreferences";
import { ProfileProvider } from "./contexte/ProfileContext";
import { FormProfile } from "./form/FormProfile";

export const ProfilePage = () => {
	const { data: cvs, isLoading } = trpc.cv.allByUser.useQuery();
	const { status } = useSession();
	const isLg = useMediaQuery("(min-width: 1024px)");
	const isMd = useMediaQuery("(min-width: 768px)");
	const isSm = useMediaQuery("(min-width: 640px)");
	const [downloadCv, setDownloadCv] = useState<CV | null>(null);
	const [visibleAssistantIa, setVisibleAssistantIa] = useState(false);
	const [visibleBuyCredits, setVisibleBuyCredits] = useState(false);
	const [pendingRecentDownload, setPendingRecentDownload] = useState<PendingDownloadKind | null>(
		null,
	);
	const [pdfExporting, setPdfExporting] = useState(false);
	const toast = useRef<Toast>(null);
	const utils = trpc.useUtils();
	const { data: downloadStatus } = trpc.user.getDownloadStatus.useQuery(
		downloadCv ? { cvId: downloadCv.id } : undefined,
		{ enabled: downloadCv != null },
	);
	const unlockedQuery = trpc.unlockedTemplate.findAll.useQuery(undefined, {
		enabled: status === "authenticated" && downloadCv != null,
	});
	const unlockedIds = useMemo(
		() => new Set((unlockedQuery.data ?? []).map((u) => u.templateId)),
		[unlockedQuery.data],
	);
	const premiumLocked = useMemo(() => {
		if (!downloadCv?.templateId || !downloadCv.template?.isPremium) {
			return false;
		}
		return isTemplateLocked(
			{
				id: downloadCv.templateId,
				isPremium: downloadCv.template.isPremium,
			},
			unlockedIds,
		);
	}, [downloadCv, unlockedIds]);
	const pdfStartMutation = trpc.pdf.start.useMutation();
	const unlockTemplateMutation = trpc.unlockedTemplate.unlock.useMutation();
	const { startCheckout: startUnlockCheckout, isPending: unlockCheckoutPending } =
		useTemplateUnlockCheckout((detail) => {
			toast.current?.show({
				severity: "error",
				summary: "Paiement impossible",
				detail,
				life: 5000,
			});
		});

	const downloadPreviewWithLogo = downloadCv
		? (downloadCv.previewUrl ??
			(downloadCv.template?.name ? `/assets/img/${downloadCv.template.name}.png` : null))
		: null;
	const downloadPreviewWithoutLogo = downloadCv?.previewUrlClean ?? downloadPreviewWithLogo;

	const runPdfExport = async (kind: PendingDownloadKind) => {
		if (!downloadCv) return;
		setPdfExporting(true);
		try {
			const { jobId } = await pdfStartMutation.mutateAsync({
				cvId: downloadCv.id,
				variant: downloadVariantFromMode(kind),
				...(downloadCv.primaryColorName ? { primaryColorName: downloadCv.primaryColorName } : {}),
			});
			await waitForPdfJobAndDownload({
				jobId,
				fileBaseName: downloadCv.title || "cv",
				getStatus: (id) => utils.pdf.status.fetch({ jobId: id }),
			});
			await utils.user.getDownloadStatus.invalidate();
			toast.current?.show({
				severity: "success",
				summary: "PDF téléchargé",
				detail:
					kind === "free" ? "Export avec logo prêt." : "Export sans logo prêt (1 crédit consommé).",
				life: 3500,
			});
			setPendingRecentDownload(null);
			setDownloadCv(null);
		} catch (err) {
			toast.current?.show({
				severity: "error",
				summary: "Export impossible",
				detail: getClientErrorMessage(err, "Une erreur est survenue."),
				life: 5000,
			});
		} finally {
			setPdfExporting(false);
		}
	};

	const requestDownload = (kind: PendingDownloadKind) => {
		if (downloadStatus?.dailyLimitReached) return;
		if (downloadStatus?.recentDownloadWarn) {
			setPendingRecentDownload(kind);
			return;
		}
		void runPdfExport(kind);
	};

	const confirmRecentDownload = () => {
		const kind = pendingRecentDownload;
		setPendingRecentDownload(null);
		if (kind) void runPdfExport(kind);
	};

	const onUnlockWithCredits = async () => {
		const templateId = downloadCv?.templateId;
		if (!templateId) return;
		try {
			await unlockTemplateMutation.mutateAsync({
				templateId,
				method: "credits",
			});
			await Promise.all([
				utils.unlockedTemplate.findAll.invalidate(),
				utils.user.getDownloadStatus.invalidate(),
			]);
			toast.current?.show({
				severity: "success",
				summary: "Modèle débloqué",
				detail: "Vous pouvez maintenant télécharger votre CV.",
				life: 3500,
			});
		} catch (err) {
			toast.current?.show({
				severity: "error",
				summary: "Déblocage impossible",
				detail: err instanceof Error ? err.message : "Une erreur est survenue.",
				life: 5000,
			});
		}
	};

	const onUnlockWithStripe = () => {
		const templateId = downloadCv?.templateId;
		if (!templateId) return;
		startUnlockCheckout(templateId, "/profile");
	};

	return (
		<FormProfile>
			<Toast ref={toast} position="top-center" />
			<DialogDownloadCv
				visible={downloadCv != null}
				onHide={() => {
					setPendingRecentDownload(null);
					setDownloadCv(null);
				}}
				title={downloadCv?.title || "Votre CV"}
				previewUrlWithLogo={downloadPreviewWithLogo}
				previewUrlWithoutLogo={downloadPreviewWithoutLogo}
				freeDownloadsRemaining={downloadStatus?.freeDownloadsRemaining ?? 0}
				downloadCredits={downloadStatus?.downloadCredits ?? 0}
				dailyLimitReached={downloadStatus?.dailyLimitReached ?? false}
				premiumLocked={premiumLocked}
				unlockPriceCredits={downloadCv?.template?.priceCredits ?? null}
				unlockPriceCents={downloadCv?.template?.priceCents ?? null}
				loading={
					pdfExporting ||
					pdfStartMutation.isPending ||
					unlockTemplateMutation.isPending ||
					unlockCheckoutPending
				}
				onDownloadFree={() => {
					requestDownload("free");
				}}
				onDownloadPaid={() => {
					requestDownload("paid");
				}}
				onUnlockWithCredits={() => {
					void onUnlockWithCredits();
				}}
				onUnlockWithStripe={onUnlockWithStripe}
				onBuyCredits={() => setVisibleBuyCredits(true)}
				onAdjust={() => setVisibleAssistantIa(true)}
			/>
			<DialogBuyCredits visible={visibleBuyCredits} onHide={() => setVisibleBuyCredits(false)} />
			<DialogRecentDownloadWarn
				visible={pendingRecentDownload != null}
				kind={pendingRecentDownload}
				loading={pdfExporting || pdfStartMutation.isPending}
				onHide={() => setPendingRecentDownload(null)}
				onConfirm={confirmRecentDownload}
			/>
			<DialogAssistantIa visible={visibleAssistantIa} onHide={() => setVisibleAssistantIa(false)} />
			<div className={"w-full p-4 md:p-8 relative"} style={{ minHeight: "calc(100vh - 70px)" }}>
				<div className="w-full flex flex-col-reverse lg:flex-row lg:justify-end gap-6">
					<div
						className="w-full hidden sm:flex flex-col gap-6"
						style={{ minHeight: "calc(100vh - 130px)" }}
					>
						<div className="w-full hidden lg:flex justify-between items-center relative">
							<TitleAppOne firstPart="DASH" secondPart="BOARD" />
						</div>
						<ProfileProvider>
							<CompoPage cvs={cvs ?? []} />
						</ProfileProvider>
					</div>
					<div
						style={{ height: !isLg ? "" : "calc(100vh - 130px)" }}
						className="w-full lg:w-96 flex flex-col gap-4 lg:contents"
					>
						<div className="w-full lg:hidden">
							<TitleAppOne firstPart="DASH" secondPart="BOARD" classNameSize="text-3xl" />
						</div>
						<div
							style={{
								minHeight: !isLg ? "" : "calc(100vh - 130px)",
								width: !isLg ? "100%" : "384px",
							}}
						>
							<ProfileCvsCard
								cvs={cvs}
								isLoading={isLoading}
								isMd={isMd}
								isSm={isSm}
								onVisionner={setDownloadCv}
							/>
						</div>
					</div>
				</div>
				<div className="mt-8 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
					<ProfileCreditPacks />
					<div className="flex flex-col gap-4">
						<ProfilePreferences />
						<ProfileDangerZone />
					</div>
				</div>
			</div>
		</FormProfile>
	);
};
