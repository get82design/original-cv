import { AppCard } from "@/components/card/AppCard";
import { TitleAppTwo } from "@/components/title/TitleAppTwo";
import type { ProfileSaveInput } from "@/services/schemas/profileSave.schema";
import { trpc } from "@utils/trpc";
import { Button } from "primereact/button";
import { ProgressSpinner } from "primereact/progressspinner";
import { Toast } from "primereact/toast";
import { useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import type { CV } from "../CompoPage";
import { PreviewImage } from "./common/PreviewImage";
import { mapCvToProfileFormValues } from "../mapCvToProfileFormValues";
import Link from "next/link";
import { useCvSlotCheckout } from "@/features/billing/useCvSlotCheckout";
import { DialogBuyCvSlot } from "./DialogBuyCvSlot";

/** Petits boutons ronds (~28 px) pour les actions au survol d’un CV. */
const ICON_BUTTON_CLASS = "!size-7 !p-0 [&_.p-button-icon]:!text-xs";

type ProfileCvsCardProps = {
	cvs: CV[] | undefined;
	isLoading: boolean;
	isMd: boolean;
	isSm: boolean;
	onVisionner: (cv: CV) => void;
};

export const ProfileCvsCard = ({
	cvs,
	isLoading,
	isMd,
	isSm,
	onVisionner,
}: ProfileCvsCardProps) => {
	const toast = useRef<Toast>(null);
	const utils = trpc.useUtils();
	const { getValues, reset } = useFormContext<ProfileSaveInput & { id?: string }>();
	const [loadingCvId, setLoadingCvId] = useState<string | null>(null);
	const [buyOpen, setBuyOpen] = useState(false);
	const cvSlotCheckout = useCvSlotCheckout(
		(detail) =>
			toast.current?.show({
				severity: "error",
				summary: "Paiement impossible",
				detail,
				life: 5000,
			}),
		() => {
			setBuyOpen(false);
			toast.current?.show({
				severity: "success",
				summary: "Emplacement ajouté",
				detail: "Vous pouvez créer un nouveau CV.",
				life: 4000,
			});
		},
	);
	// Quota serveur (base + emplacements achetés) ; le nombre de CV suit la liste affichée.
	const used = cvs?.length ?? cvSlotCheckout.cvUsed;
	const limit = cvSlotCheckout.cvLimit;
	const freeSlots = limit != null && used != null ? Math.max(0, limit - used) : 0;

	const recoverFromCv = async (cvId: string) => {
		setLoadingCvId(cvId);
		try {
			const cv = await utils.cv.byId.fetch({ id: cvId });
			if (!cv) {
				throw new Error("CV introuvable");
			}
			const current = getValues();
			const mapped = mapCvToProfileFormValues(cv);
			reset(
				{
					...mapped,
					...(current.id != null ? { id: current.id } : {}),
					...(mapped.description != null
						? {
								description: {
									description: mapped.description.description,
									...(current.description?.id != null ? { id: current.description.id } : {}),
								},
							}
						: { description: null }),
					...(mapped.philosophy != null
						? {
								philosophy: {
									citation: mapped.philosophy.citation,
									author: mapped.philosophy.author ?? null,
									...(current.philosophy?.id != null ? { id: current.philosophy.id } : {}),
								},
							}
						: { philosophy: null }),
				},
				{ keepDefaultValues: false },
			);
			toast.current?.show({
				severity: "success",
				summary: "Données récupérées",
				detail: "Le formulaire profil a été rempli avec ce CV. Pensez à enregistrer.",
				life: 4500,
			});
		} catch (err) {
			toast.current?.show({
				severity: "error",
				summary: "Récupération impossible",
				detail: err instanceof Error ? err.message : "Une erreur est survenue.",
				life: 5000,
			});
		} finally {
			setLoadingCvId(null);
		}
	};

	return (
		<>
			<Toast ref={toast} position="top-center" />
			<DialogBuyCvSlot
				visible={buyOpen}
				onHide={() => setBuyOpen(false)}
				slot={cvSlotCheckout.slot}
			/>
			<AppCard className={"min-h-full flex flex-col gap-4"}>
				<div className="flex items-center justify-between gap-3">
					<TitleAppTwo firstPart={"Vos"} secondPart={"CVs"} size={"text-2xl"} withSpace />
					{used != null && limit != null && (
						<span
							title="CV enregistrés / emplacements"
							className="rounded-full border border-zinc-300 px-3 py-0.5 text-sm font-semibold text-zinc-700 dark:border-zinc-600 dark:text-zinc-200"
						>
							{used}/{limit}
						</span>
					)}
				</div>
				{isLoading ? (
					<ProgressSpinner
						style={{ width: "50px", height: "50px" }}
						strokeWidth="8"
						fill="var(--surface-ground)"
						animationDuration=".5s"
					/>
				) : (
					<>
						<div className="flex w-full flex-col items-center gap-4">
							{cvs?.map((cv) => {
								const busy = loadingCvId === cv.id;
								return (
									<PreviewImage
										key={cv?.id}
										width={!isMd ? "w-full p-2" : "w-2/3"}
										cv={cv}
										actionPosition="top-right"
										alwaysShowAction={!isMd}
										action={
											<>
												{isMd && (
													<Button
														icon="pi pi-eye"
														rounded
														className={ICON_BUTTON_CLASS}
														aria-label="Visionner le CV"
														tooltip="Visionner"
														tooltipOptions={{ position: "bottom" }}
														onClick={() => onVisionner(cv)}
													/>
												)}
												{isMd && (
													<Link href={`/cv/${cv?.id}`} aria-label="Modifier le CV">
														<Button
															type="button"
															icon="pi pi-pencil"
															rounded
															className={ICON_BUTTON_CLASS}
															tooltip="Modifier"
															tooltipOptions={{ position: "bottom" }}
														/>
													</Link>
												)}
												{isSm && (
													<Button
														icon="pi pi-file-import"
														rounded
														className={ICON_BUTTON_CLASS}
														aria-label="Récupérer les données du CV"
														tooltip="Récupérer les données du CV"
														tooltipOptions={{ position: "bottom" }}
														loading={busy}
														disabled={loadingCvId != null}
														onClick={(e) => {
															e.preventDefault();
															if (cv.id) void recoverFromCv(cv.id);
														}}
													/>
												)}
											</>
										}
									/>
								);
							})}
						</div>
						<div className="flex w-full flex-col items-center gap-2">
							{freeSlots > 0 && (
								<Link href="/cv/0" className="w-full">
									<Button
										type="button"
										icon="pi pi-plus"
										label={
											freeSlots > 1
												? `Créer un nouveau CV (${freeSlots} emplacements libres)`
												: "Créer un nouveau CV"
										}
										className="w-full"
									/>
								</Link>
							)}
							<Button
								type="button"
								icon="pi pi-plus-circle"
								label="Ajouter un emplacement"
								outlined
								className="w-full"
								onClick={() => setBuyOpen(true)}
							/>
						</div>
					</>
				)}
			</AppCard>
		</>
	);
};
