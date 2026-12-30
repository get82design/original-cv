import Link from "next/link";
import { Button } from "primereact/button";
import { ProgressSpinner } from "primereact/progressspinner";
import { Toast } from "primereact/toast";
import { useRef, useState } from "react";
import { AppCard } from "@/components/card/AppCard";
import { TitleAppTwo } from "@/components/title/TitleAppTwo";
import { useCvSlotCheckout } from "@/features/billing/useCvSlotCheckout";
import type { CV } from "../CompoPage";
import { recoverCvHref } from "../profileRoutes";
import { PreviewImage } from "./common/PreviewImage";
import { DialogBuyCvSlot } from "./DialogBuyCvSlot";
import { DialogDeleteCv } from "./DialogDeleteCv";

/** Petits boutons ronds (~28 px) pour les actions au survol d’un CV. */
const ICON_BUTTON_CLASS = "!size-7 !p-0 [&_.p-button-icon]:!text-xs";

type ProfileCvsCardProps = {
	cvs: CV[] | undefined;
	isLoading: boolean;
	isMd: boolean;
	onVisionner: (cv: CV) => void;
};

export const ProfileCvsCard = ({ cvs, isLoading, isMd, onVisionner }: ProfileCvsCardProps) => {
	const toast = useRef<Toast>(null);
	const [buyOpen, setBuyOpen] = useState(false);
	const [cvToDelete, setCvToDelete] = useState<CV | null>(null);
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

	return (
		<>
			<Toast ref={toast} position="top-center" />
			<DialogBuyCvSlot
				visible={buyOpen}
				onHide={() => setBuyOpen(false)}
				slot={cvSlotCheckout.slot}
			/>
			<DialogDeleteCv
				cv={cvToDelete}
				onHide={() => setCvToDelete(null)}
				onDeleted={() =>
					toast.current?.show({ severity: "success", summary: "CV supprimé", life: 4000 })
				}
				onError={(detail) =>
					toast.current?.show({
						severity: "error",
						summary: "Suppression impossible",
						detail,
						life: 5000,
					})
				}
			/>
			<AppCard className="flex flex-col gap-4">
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
						<div className="grid w-full grid-cols-2 gap-4">
							{cvs?.map((cv) => {
								return (
									<PreviewImage
										key={cv?.id}
										width="w-full"
										cv={cv}
										actionPosition="top-right"
										alwaysShowAction={!isMd}
										action={
											<>
												<Button
													type="button"
													icon="pi pi-eye"
													rounded
													className={ICON_BUTTON_CLASS}
													aria-label="Visionner le CV"
													tooltip="Visionner"
													tooltipOptions={{ position: "bottom" }}
													onClick={() => onVisionner(cv)}
												/>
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
												{cv.id && (
													<Link
														href={recoverCvHref(cv.id)}
														aria-label="Récupérer les données du CV"
													>
														<Button
															type="button"
															icon="pi pi-file-import"
															rounded
															className={ICON_BUTTON_CLASS}
															tooltip="Récupérer les données du CV"
															tooltipOptions={{ position: "bottom" }}
														/>
													</Link>
												)}
												<Button
													type="button"
													icon="pi pi-trash"
													rounded
													severity="danger"
													className={ICON_BUTTON_CLASS}
													aria-label="Supprimer le CV"
													tooltip="Supprimer"
													tooltipOptions={{ position: "bottom" }}
													onClick={() => setCvToDelete(cv)}
												/>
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
