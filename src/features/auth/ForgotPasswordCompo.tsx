import { trpc } from "@utils/trpc";
import Link from "next/link";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { useState } from "react";
import { AppCard } from "@/components/card/AppCard";
import { forgotPasswordSchema } from "@/services/schemas/auth.schema";

export const ForgotPasswordCompo = () => {
	const forgot = trpc.user.forgotPassword.useMutation();
	const [email, setEmail] = useState("");
	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setMessage(null);
		setError(null);
		const parsed = forgotPasswordSchema.safeParse({ email });
		if (!parsed.success) {
			setError(
				email.trim() ? "Cette adresse email n’est pas valide." : "Saisissez votre adresse email.",
			);
			return;
		}
		forgot.mutate(parsed.data, {
			onSuccess: () =>
				setMessage(
					"Si un compte est associé à cet email, vous recevrez un lien de réinitialisation.",
				),
			onError: () => setError("Impossible d'envoyer l'email. Réessayez plus tard."),
		});
	};

	return (
		<div
			className="flex flex-col items-center justify-center px-4 py-6"
			style={{ minHeight: "calc(100vh - 58px)" }}
		>
			<AppCard className="auth-form w-full max-w-md md:w-1/2 md:max-w-none flex flex-col gap-3 p-5 md:p-8">
				<h1 className="font-light text-4xl text-center mt-4">
					Original
					<span className="text-primary dark:text-primary-dark font-bold">CV</span>
				</h1>
				<p className="text-center text-xl font-semibold text-gray-400 dark:text-gray-600">
					Mot de passe oublié
				</p>
				<form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 mt-6">
					<InputText
						type="email"
						placeholder="Email"
						aria-label="Email"
						autoComplete="email"
						className="w-full"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
					/>
					<Button
						type="submit"
						label="Envoyer"
						className="w-full"
						disabled={forgot.isPending}
						loading={forgot.isPending}
					/>
					{message && <p className="text-green-600 text-center text-sm">{message}</p>}
					{error && (
						<p role="alert" className="text-red-500 text-center text-sm">
							{error}
						</p>
					)}
					<Link
						href="/login"
						className="text-center text-sm text-primary dark:text-primary-dark hover:underline"
					>
						Retour à la connexion
					</Link>
				</form>
			</AppCard>
		</div>
	);
};
