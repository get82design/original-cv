import { Button } from "primereact/button";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/router";
import { trpc } from "@utils/trpc";
import { DialogDeleteAccount } from "@/components/dialog/DialogDeleteAccount";
import { getClientErrorMessage } from "@/utils/clientError";
import { ACCOUNT_GRACE_DAYS } from "@/services/user/deleteAccount.constants";
import { Toast } from "primereact/toast";
import { useRef } from "react";

/**
 * Zone dangereuse profil — suppression de compte (RGPD).
 */
export const ProfileDangerZone = () => {
	const [visible, setVisible] = useState(false);
	const toast = useRef<Toast>(null);
	const router = useRouter();
	const deleteMutation = trpc.user.deleteAccount.useMutation();

	const [exporting, setExporting] = useState(false);

	const onExport = async () => {
		setExporting(true);
		try {
			const res = await fetch("/api/export-data");
			if (!res.ok) throw new Error("Export impossible");
			const url = URL.createObjectURL(await res.blob());
			const a = document.createElement("a");
			a.href = url;
			a.download = `mes-donnees-${new Date().toISOString().slice(0, 10)}.zip`;
			a.click();
			URL.revokeObjectURL(url);
		} catch (err) {
			toast.current?.show({
				severity: "error",
				summary: "Export impossible",
				detail: getClientErrorMessage(err, "Une erreur est survenue."),
				life: 5000,
			});
		} finally {
			setExporting(false);
		}
	};

	const onConfirm = async (confirmation: string) => {
		try {
			await deleteMutation.mutateAsync({ confirmation });
			setVisible(false);
			await signOut({ redirect: false });
			await router.replace("/");
		} catch (err) {
			toast.current?.show({
				severity: "error",
				summary: "Suppression impossible",
				detail: getClientErrorMessage(err, "Une erreur est survenue."),
				life: 5000,
			});
		}
	};

	return (
		<>
			<Toast ref={toast} position="top-center" />
			<section className="mt-8 rounded-lg border border-surface-200 p-4 dark:border-surface-700">
					<p className="m-0 text-sm font-semibold">Mes données</p>
					<p className="m-0 mt-1 text-xs leading-relaxed opacity-80">
						Téléchargez une copie de vos données (compte, profil, CV, historique, PDF) au format ZIP.
					</p>
					<Button
						type="button"
						label="Télécharger mes données"
						icon="pi pi-download"
						outlined
						className="mt-3"
						loading={exporting}
						onClick={() => void onExport()}
					/>
				</section>
				<section className="mt-4 rounded-lg border border-red-200 bg-red-50/60 p-4 dark:border-red-900/60 dark:bg-red-950/30">
				<p className="m-0 text-sm font-semibold text-red-800 dark:text-red-200">
					Zone dangereuse
				</p>
				<p className="m-0 mt-1 text-xs leading-relaxed text-red-700/90 dark:text-red-300/90">
					Votre compte est désactivé immédiatement, puis supprimé définitivement au bout de{" "}
					{ACCOUNT_GRACE_DAYS} jours. Reconnectez-vous avant cette échéance pour l’annuler.
				</p>
				<Button
					type="button"
					label="Supprimer mon compte"
					icon="pi pi-trash"
					severity="danger"
					outlined
					className="mt-3"
					onClick={() => setVisible(true)}
				/>
			</section>
			<DialogDeleteAccount
				visible={visible}
				loading={deleteMutation.isPending}
				onHide={() => {
					if (deleteMutation.isPending) return;
					setVisible(false);
				}}
				onConfirm={(confirmation) => {
					void onConfirm(confirmation);
				}}
			/>
		</>
	);
};
