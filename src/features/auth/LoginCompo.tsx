import Link from "next/link";
import { useRouter } from "next/router";
import { signIn } from "next-auth/react";
import { Button } from "primereact/button";
import { Checkbox } from "primereact/checkbox";
import { Divider } from "primereact/divider";
import { FloatLabel } from "primereact/floatlabel";
import { InputText } from "primereact/inputtext";
import { useState } from "react";
import { FaGithub, FaGoogle } from "react-icons/fa";
import { AppCard } from "../../components/card/AppCard";
import { hasGuestCvDraft } from "../cv-editor/utils/guestCvDraft";
import { readAcquisition, withAcquisition } from "./acquisitionFromUrl";
import { postLoginPath } from "./postLoginPath";

export const LoginCompo = () => {
	const router = useRouter();
	const [form, setForm] = useState({
		email: "",
		password: "",
	});
	const [remember, setRemember] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const nextPath = () =>
		postLoginPath(router.query.callbackUrl, hasGuestCvDraft(), window.location.origin);

	/** Un compte OAuth peut être créé depuis /login : la source (UTM / referrer) suit le callbackUrl. */
	const oauthCallbackUrl = () =>
		withAcquisition(
			nextPath(),
			readAcquisition(router.query, document.referrer, window.location.host),
		);

	const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const form = new FormData(e.currentTarget);
		const result = await signIn("credentials", {
			email: String(form.get("email")),
			password: String(form.get("password")),
			remember: String(remember),
			redirect: false,
		});
		if (result?.ok) router.push(nextPath());
		else setError("Email ou mot de passe incorrect");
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
					Welcome back!
				</p>
				{router.query.error === "AccountDisabled" && (
					<p role="alert" className="text-center text-red-500">
						Ce compte est désactivé. La connexion n’est pas possible.
					</p>
				)}
				{router.query.error === "EmailNotVerified" && (
					<p role="alert" className="text-center text-red-500">
						L’adresse email de ce compte Google ou GitHub n’est pas vérifiée. Vérifiez-la chez
						Google ou GitHub, puis réessayez.
					</p>
				)}
				<div className="flex flex-col sm:flex-row justify-around gap-3 sm:gap-4 my-4">
					{/* //! pas encore mis en place */}
					<Button
						onClick={() =>
							signIn("google", {
								callbackUrl: oauthCallbackUrl(),
							})
						}
						outlined
						color="light"
						className="w-full text-black dark:text-white flex justify-center items-center gap-2"
					>
						<FaGoogle />
						Google
					</Button>
					<Button
						onClick={() =>
							signIn("github", {
								callbackUrl: oauthCallbackUrl(),
							})
						}
						outlined
						color="light"
						className="w-full text-black dark:text-white flex justify-center items-center gap-2"
					>
						<FaGithub />
						Github
					</Button>
				</div>
				<Divider align="center">
					<span className="bg-white dark:bg-black p-2">Ou</span>
				</Divider>
				<form onSubmit={onSubmit}>
					<div className="w-full flex flex-col gap-3 mt-4">
						<FloatLabel>
							<InputText
								id="email"
								name="email"
								type="email"
								value={form.email}
								onChange={(e) => setForm({ ...form, email: e.target.value })}
								className="w-full rounded-md"
								required
							/>
							<label htmlFor="email">Email</label>
							{error && <p className="text-red-500">{error}</p>}
						</FloatLabel>
						<FloatLabel>
							<InputText
								id="password"
								name="password"
								type="password"
								value={form.password}
								onChange={(e) => setForm({ ...form, password: e.target.value })}
								className="w-full rounded-md"
								required
							/>
							<label htmlFor="password">Password</label>
							{error && <p className="text-red-500">{error}</p>}
						</FloatLabel>
						<div className="flex justify-between items-center my-2">
							<div className="flex items-center gap-2">
								<Checkbox
									inputId="remember"
									checked={remember}
									onChange={(e) => setRemember(!!e.checked)}
								/>
								<label htmlFor="remember">Se souvenir de moi</label>
							</div>
							<Link
								href="/forgot-password"
								className="text-sm text-primary dark:text-primary-dark hover:underline"
							>
								Mot de passe oublié ?
							</Link>
						</div>
						<Button
							type="submit"
							className="w-full bg-primary hover:bg-primary-dark font-semibold uppercase flex justify-center dark:bg-primary-dark hover:dark:bg-primary text-white dark:text-black rounded-md"
						>
							Se connecter
						</Button>
					</div>
					<p className="text-center text-sm text-gray-400 dark:text-gray-600 mt-3">
						Vous n'avez pas de compte ?{" "}
						<Link
							href="/register"
							className="text-primary hover:text-primary-dark dark:text-primary-dark hover:dark:text-primary hover:underline"
						>
							S'inscrire
						</Link>
					</p>
				</form>
			</AppCard>
		</div>
	);
};
