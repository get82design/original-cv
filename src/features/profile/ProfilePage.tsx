import { trpc } from "@utils/trpc";
import { useMediaQuery } from "@utils/useWindowWidth";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { Toast } from "primereact/toast";
import { useEffect, useMemo, useRef, useState } from "react";
import { DialogAssistantIa } from "@/components/dialog/DialogAssistantIa";
import { DialogBuyCredits } from "@/components/dialog/DialogBuyCredits";
import { DialogDownloadCv } from "@/components/dialog/DialogDownloadCv";
import {
	DialogRecentDownloadWarn,
	type PendingDownloadKind,
} from "@/components/dialog/DialogRecentDownloadWarn";
import { TitleAppOne } from "@/components/title/TitleAppOne";
import { getClientErrorMessage } from "@/utils/clientError";
import type { SalesConsent } from "@/utils/salesTerms";
import { useTemplateUnlockCheckout } from "../billing/useTemplateUnlockCheckout";
import {
	downloadVariantFromMode,
	waitForPdfJobAndDownload,
} from "../cv-editor/utils/downloadPdfFromJob";
import { isTemplateLocked } from "../cv-editor/utils/isTemplateLocked";
import type { CV } from "./CompoPage";
import { DashboardActivity } from "./compo/dashboard/DashboardActivity";
import { DashboardHero } from "./compo/dashboard/DashboardHero";
import { DashboardNextAction } from "./compo/dashboard/DashboardNextAction";
import { ProfileCvsCard } from "./compo/ProfileCvsCard";
import { ProfileDangerZone } from "./compo/ProfileDangerZone";
import { ProfilePreferences } from "./compo/ProfilePreferences";
import { ProfileWithdrawal } from "./compo/ProfileWithdrawal";

export const ProfilePage = () => {
	const { data: cvs, isLoading } = trpc.cv.allByUser.useQuery();
	const { data: summary } = trpc.dashboard.summary.useQuery();
	const { status } = useSession();
	const isMd = useMediaQuery("(min-width: 768px)");
	const [downloadCv, setDownloadCv] = useState<CV | null>(null);
	const [visibleAssistantIa, setVisibleAssistantIa] = useState(false);
	const [visibleBuyCredits, setVisibleBuyCredits] = useState(false);
	const [pendingRecentDownload, setPendingRecentDownload] = useState<PendingDownloadKind | null>(
		null,
	);
	const [pdfExporting, setPdfExporting] = useState(false);
	const router = useRouter();
	const toast = useRef<Toast>(null);
	const toastedCheckout = useRef<string | null>(null);
	const utils = trpc.useUtils();

	// Retour Stripe Checkout (achat de crédits) : ?checkout=success|cancel
	useEffect(() => {
		if (!router.isReady) return;
		const flag = router.query.checkout;
		if (flag !== "success" && flag !== "cancel") return;
		if (toastedCheckout.current === flag) return;
		toastedCheckout.current = flag;
		if (flag === "success") {
			void utils.dashboard.summary.invalidate();
			void utils.user.getDownloadStatus.invalidate();
			void utils.billing.listPurchasablePacks.invalidate();
			void utils.billing.getCvSlotOffer.invalidate();
			void utils.unlockedTemplate.findAll.invalidate();
			toast.current?.show({
				severity: "success",
				summary: "Paiement reçu",
				detail: "Votre achat sera pris en compte dans un instant.",
				life: 4000,
			});
		} else {
			toast.current?.show({ severity: "info", summary: "Paiement annulé", life: 3000 });
		}
		void router.replace("/profile", undefined, { shallow: true });
	}, [router, utils]);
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
			await Promise.all([
				utils.user.getDownloadStatus.invalidate(),
				utils.dashboard.summary.invalidate(),
			]);
			toast.current?.show({
				severity: "success",
				summary: "PDF téléchargé",
				detail:
					kind === "free"
						? "Export avec logo prêt (1 Mini consommé)."
						: "Export sans logo prêt (1 Original consommé).",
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
				utils.dashboard.summary.invalidate(),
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

	const onUnlockWithStripe = (consent: SalesConsent) => {
		const templateId = downloadCv?.templateId;
		if (!templateId) return;
		startUnlockCheckout(templateId, consent, "/profile");
	};

	return (
		<>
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
			<div className="w-full p-4 md:p-8 relative" style={{ minHeight: "calc(100vh - 70px)" }}>
				<TitleAppOne firstPart="DASH" secondPart="BOARD" classNameSize="text-3xl md:text-5xl" />
				<div className="mt-6 flex flex-col gap-6">
					<DashboardHero summary={summary} onBuyCredits={() => setVisibleBuyCredits(true)} />
					<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
						<div className="flex flex-col gap-6 lg:col-span-2">
							{summary && (
								<DashboardNextAction summary={summary} firstCvId={cvs?.[0]?.id ?? null} />
							)}
							<DashboardActivity activity={summary?.activity ?? []} />
						</div>
						<div id="vos-cvs" className="scroll-mt-4">
							<ProfileCvsCard
								cvs={cvs}
								isLoading={isLoading}
								isMd={isMd}
								onVisionner={setDownloadCv}
							/>
						</div>
					</div>
				</div>
				<div className="mt-8 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
					<div className="flex flex-col gap-4">
						<ProfilePreferences />
						<ProfileWithdrawal />
					</div>
					<ProfileDangerZone />
				</div>
			</div>
		</>
	);
};
