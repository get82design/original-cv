import Link from "next/link";
import { Button } from "primereact/button";
import { AppCard } from "@/components/card/AppCard";
import { isCvUnavailable } from "../utils/cvLoadError";

interface CvLoadErrorProps {
	error: unknown;
	onRetry: () => void;
}

/** Remplace l'éditeur quand le CV demandé ne peut pas être ouvert. */
export const CvLoadError = ({ error, onRetry }: CvLoadErrorProps) => {
	const unavailable = isCvUnavailable(error);
	return (
		<AppCard className="mx-auto mt-10 flex max-w-lg flex-col items-center gap-4 p-6 text-center">
			<h1 className="m-0 text-2xl font-semibold">
				{unavailable ? "CV introuvable" : "Impossible d’ouvrir ce CV"}
			</h1>
			<p className="m-0 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
				{unavailable
					? "Ce CV n’existe pas, a été supprimé ou n’appartient pas à votre compte."
					: "Le chargement a échoué. Vérifiez votre connexion, puis réessayez."}
			</p>
			<div className="flex flex-wrap justify-center gap-2">
				{unavailable ? (
					<Link href="/cv/0">
						<Button type="button" label="Créer un CV" outlined />
					</Link>
				) : (
					<Button type="button" label="Réessayer" outlined onClick={onRetry} />
				)}
				<Link href="/profile">
					<Button type="button" label="Voir mes CV" />
				</Link>
			</div>
		</AppCard>
	);
};
