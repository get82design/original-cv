import { useRouter } from "next/router";
import { Button } from "primereact/button";
import { useCvFormSave } from "@/features/cv-editor/component/form/CvFormSaveContext";
import { hasGuestCvDraft, saveGuestCvDraft } from "@/features/cv-editor/utils/guestCvDraft";
import type { CvFormValues } from "@/services/schemas/cvSave.schema";

interface CvSaveOrRegisterButtonProps {
	status: string;
	isSubmitting: boolean;
	getValues: () => CvFormValues;
}

/** « Sauver votre CV » si connecté, sinon « Créer un compte » (brouillon invité conservé). */
export function CvSaveOrRegisterButton({
	status,
	isSubmitting,
	getValues,
}: CvSaveOrRegisterButtonProps) {
	const router = useRouter();
	const { requestSave } = useCvFormSave();

	if (status === "authenticated") {
		return (
			<Button
				loading={isSubmitting}
				type="button"
				onClick={requestSave}
				className="flex justify-center bg-primary hover:bg-primary-dark dark:bg-primary-dark dark:hover:bg-primary text-white dark:text-black font-semibold"
			>
				Sauver votre CV
			</Button>
		);
	}

	return (
		<Button
			outlined
			type="button"
			className="flex justify-center font-semibold"
			onClick={() => {
				// Un CV modifié est gardé au changement de page (FormCv). Ici : seulement le modèle choisi,
				// sans écraser un brouillon existant.
				if (!hasGuestCvDraft()) saveGuestCvDraft(getValues());
				router.push("/register");
			}}
		>
			Créer un compte
		</Button>
	);
}
