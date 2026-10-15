import { Dialog } from "primereact/dialog";
import { CvSlotBuyPanel, type CvSlotBuyOptions } from "@/features/billing/CvSlotBuyPanel";

type DialogBuyCvSlotProps = {
	visible: boolean;
	onHide: () => void;
	/** Offre d'emplacement ; null tant qu'elle n'est pas chargée. */
	slot: CvSlotBuyOptions | null;
};

/** Achat d'un emplacement de CV supplémentaire depuis le profil (€ ou crédits). */
export const DialogBuyCvSlot = ({ visible, onHide, slot }: DialogBuyCvSlotProps) => (
	<Dialog
		visible={visible}
		onHide={onHide}
		header="Ajouter un emplacement"
		style={{ width: "480px", maxWidth: "92vw" }}
		className="dialog-cv-limit"
		closable={!slot?.pending}
	>
		<div className="flex flex-col gap-4 p-2 text-zinc-900 dark:text-zinc-100">
			<p className="m-0 text-sm leading-relaxed">
				Un emplacement supplémentaire vous permet d’enregistrer un CV de plus. Il est à vous pour
				toujours.
			</p>
			<CvSlotBuyPanel slot={slot} />
		</div>
	</Dialog>
);
