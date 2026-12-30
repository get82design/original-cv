import { trpc } from "@utils/trpc";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { getClientErrorMessage } from "@/utils/clientError";
import type { CV } from "../CompoPage";

interface DialogDeleteCvProps {
	/** CV à supprimer ; `null` = fenêtre fermée. */
	cv: CV | null;
	onHide: () => void;
	onDeleted: () => void;
	onError: (detail: string) => void;
}

export const DialogDeleteCv = ({ cv, onHide, onDeleted, onError }: DialogDeleteCvProps) => {
	const utils = trpc.useUtils();
	const { mutate, isPending } = trpc.cv.delete.useMutation({
		onSuccess: async () => {
			// Liste, compteur d'emplacements et « Prochaine étape » suivent la suppression.
			await Promise.all([
				utils.cv.allByUser.invalidate(),
				utils.dashboard.summary.invalidate(),
				utils.billing.getCvSlotOffer.invalidate(),
			]);
			onHide();
			onDeleted();
		},
		onError: (err) => {
			onHide();
			onError(getClientErrorMessage(err));
		},
	});

	const footer = (
		<div className="flex flex-wrap justify-end gap-2">
			<Button
				type="button"
				label="Annuler"
				outlined
				onClick={onHide}
				disabled={isPending}
				className="!text-zinc-600 dark:!text-zinc-300 !border-zinc-300 dark:!border-zinc-600 hover:!bg-zinc-100 dark:hover:!bg-zinc-800"
			/>
			<Button
				type="button"
				label="Supprimer ce CV"
				icon="pi pi-trash"
				severity="danger"
				loading={isPending}
				disabled={isPending}
				onClick={() => cv && mutate({ id: cv.id })}
				className="font-semibold"
			/>
		</div>
	);

	return (
		<Dialog
			visible={cv !== null}
			onHide={() => !isPending && onHide()}
			header="Supprimer ce CV ?"
			style={{ width: "28rem", maxWidth: "94vw" }}
			className="dialog-delete-cv"
			footer={footer}
			closable={!isPending}
		>
			<p className="m-0 py-2 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100">
				« {cv?.title} », ses PDF et ses résultats IA seront supprimés définitivement. Votre profil
				et vos crédits ne changent pas, et l’emplacement redevient libre.
			</p>
		</Dialog>
	);
};
