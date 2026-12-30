import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";

interface DialogUnsavedChangesProps {
	visible: boolean;
	saving: boolean;
	/** Texte propre à l'écran quitté (éditeur par défaut). */
	message?: string;
	onStay: () => void;
	onLeave: () => void;
	onSaveAndLeave: () => void;
}

export const DialogUnsavedChanges = ({
	visible,
	saving,
	message = "Vos dernières modifications seront perdues si vous quittez l’éditeur sans enregistrer. Fermez cette fenêtre pour continuer à modifier votre CV.",
	onStay,
	onLeave,
	onSaveAndLeave,
}: DialogUnsavedChangesProps) => {
	const footer = (
		<div className="flex flex-wrap justify-end gap-2">
			<Button
				type="button"
				label="Quitter sans enregistrer"
				outlined
				disabled={saving}
				onClick={onLeave}
				className="!text-zinc-600 dark:!text-zinc-300 !border-zinc-300 dark:!border-zinc-600 hover:!bg-zinc-100 dark:hover:!bg-zinc-800"
			/>
			<Button
				type="button"
				label="Enregistrer et quitter"
				loading={saving}
				disabled={saving}
				onClick={onSaveAndLeave}
				className="bg-primary hover:bg-primary-dark dark:bg-primary-dark dark:hover:bg-primary text-white dark:text-black font-semibold"
			/>
		</div>
	);

	return (
		<Dialog
			visible={visible}
			onHide={() => !saving && onStay()}
			header="Modifications non enregistrées"
			style={{ width: "30rem", maxWidth: "92vw" }}
			className="dialog-unsaved-changes"
			footer={footer}
			closable={!saving}
		>
			<p className="m-0 py-2 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100">{message}</p>
		</Dialog>
	);
};
