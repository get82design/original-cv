import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { useState } from "react";

/** Affiché une fois, après la connexion Google ou GitHub qui a retiré l'ancien mot de passe. */
export function DialogPasswordRemoved() {
	const { data: session, update } = useSession();
	const router = useRouter();
	const [closed, setClosed] = useState(false);

	const close = async () => {
		setClosed(true);
		await update({ passwordRemoved: false });
	};

	const footer = (
		<div className="flex flex-wrap justify-end gap-2">
			<Button
				type="button"
				label="Définir un mot de passe"
				outlined
				onClick={() => void close().then(() => router.push("/forgot-password"))}
				className="!text-zinc-600 dark:!text-zinc-300 !border-zinc-300 dark:!border-zinc-600 hover:!bg-zinc-100 dark:hover:!bg-zinc-800"
			/>
			<Button
				type="button"
				label="J’ai compris"
				onClick={() => void close()}
				className="bg-primary hover:bg-primary-dark dark:bg-primary-dark dark:hover:bg-primary text-white dark:text-black font-semibold"
			/>
		</div>
	);

	return (
		<Dialog
			visible={!!session?.passwordRemoved && !closed}
			onHide={() => void close()}
			header="Votre mot de passe a été retiré"
			style={{ width: "32rem", maxWidth: "92vw" }}
			className="dialog-password-removed"
			footer={footer}
		>
			<div className="flex flex-col gap-3 py-2 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100">
				<p className="m-0">
					Un compte avec un mot de passe existait déjà pour votre adresse email, sans que cette
					adresse ait été vérifiée. Par sécurité, l’ancien mot de passe ne fonctionne plus et les
					autres appareils ont été déconnectés.
				</p>
				<p className="m-0">
					Vos CV et vos crédits sont conservés. Connectez-vous avec Google ou GitHub, ou définissez
					un nouveau mot de passe.
				</p>
			</div>
		</Dialog>
	);
}
