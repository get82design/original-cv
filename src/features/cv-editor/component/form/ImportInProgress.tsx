import { Button } from "primereact/button";

/** Sous le bouton d’import pendant la lecture du PDF : durée à prévoir et annulation. */
export const ImportInProgress = ({ onCancel }: { onCancel?: (() => void) | undefined }) => (
	<div className="flex flex-col items-center gap-2" aria-live="polite">
		<p className="m-0 text-center text-xs text-zinc-600 dark:text-zinc-400">
			La lecture du PDF peut prendre jusqu’à 2 minutes.
		</p>
		<Button
			type="button"
			outlined
			label="Annuler l’import"
			onClick={onCancel}
			className="!text-zinc-700 dark:!text-zinc-200 !border-zinc-300 dark:!border-zinc-600 hover:!bg-zinc-100 dark:hover:!bg-zinc-800"
		/>
	</div>
);
