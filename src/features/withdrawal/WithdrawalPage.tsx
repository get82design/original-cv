import { trpc } from "@utils/trpc";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { type FormEvent, useState } from "react";
import { v4 as uuid } from "uuid";
import { formatEuros } from "@/features/billing/PromoPrice";
import {
	type SubmitWithdrawalInput,
	submitWithdrawalSchema,
} from "@/services/schemas/withdrawal.schema";
import { getClientErrorMessage } from "@/utils/clientError";
import {
	formatIsoDay,
	formatParisDateTime,
	parisIsoDay,
	WITHDRAWAL_PRODUCT_LABELS,
} from "@/utils/withdrawal";
import type { OrderKind } from "../../../generated/prisma/enums";

const linkClass = "text-primary hover:underline dark:text-primary-dark";
const labelClass = "mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300";

/** Valeur du choix « l'achat n'est pas dans la liste ». */
const OTHER_ORDER = "other";

const PRODUCT_OPTIONS = (Object.keys(WITHDRAWAL_PRODUCT_LABELS) as OrderKind[]).map((value) => ({
	value,
	label: WITHDRAWAL_PRODUCT_LABELS[value],
}));

const EMPTY_FORM = {
	firstName: "",
	lastName: "",
	email: "",
	orderId: OTHER_ORDER,
	product: null as OrderKind | null,
	purchaseDate: "",
	purchaseReference: "",
};

/**
 * Rétractation en ligne : saisie, récapitulatif, puis accusé. Le compte est facultatif.
 * La réponse ne dit jamais si une commande a été retrouvée.
 */
export const WithdrawalPage = () => {
	const { data: session, status } = useSession();
	const [form, setForm] = useState(EMPTY_FORM);
	const [emailTouched, setEmailTouched] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [review, setReview] = useState<SubmitWithdrawalInput | null>(null);
	const ordersQuery = trpc.withdrawal.listMyOrders.useQuery(undefined, {
		enabled: status === "authenticated",
	});
	const mutation = trpc.withdrawal.submit.useMutation({
		onError: (err) => setError(getClientErrorMessage(err, "Une erreur est survenue.")),
	});

	const orders = ordersQuery.data ?? [];
	const selectedOrder = orders.find((order) => order.id === form.orderId) ?? null;
	const email = emailTouched ? form.email : form.email || (session?.user?.email ?? "");

	const patch = (values: Partial<typeof EMPTY_FORM>) => setForm((prev) => ({ ...prev, ...values }));

	const goToReview = (e: FormEvent) => {
		e.preventDefault();
		setError(null);
		const parsed = submitWithdrawalSchema.safeParse({
			// Une clé par récapitulatif : revenir corriger puis confirmer crée bien une nouvelle demande.
			idempotencyKey: uuid(),
			firstName: form.firstName,
			lastName: form.lastName,
			email,
			...(selectedOrder
				? { orderId: selectedOrder.id }
				: {
						...(form.product ? { product: form.product } : {}),
						...(form.purchaseDate ? { purchaseDate: form.purchaseDate } : {}),
						...(form.purchaseReference.trim() ? { purchaseReference: form.purchaseReference } : {}),
					}),
		});
		if (!parsed.success) {
			setError(parsed.error.issues[0]?.message ?? "Vérifiez les informations saisies.");
			return;
		}
		setReview(parsed.data);
	};

	const confirm = () => {
		if (!review || mutation.isPending) return;
		setError(null);
		mutation.mutate(review);
	};

	const summary: [string, string][] = review
		? [
				["Nom", `${review.firstName} ${review.lastName}`],
				["E-mail pour l’accusé de réception", review.email],
				...(selectedOrder
					? ([
							[
								"Achat",
								`${selectedOrder.productLabel} — ${formatEuros(selectedOrder.amountCents)}, le ${formatIsoDay(parisIsoDay(selectedOrder.paidAt))}`,
							],
						] as [string, string][])
					: []),
				...(review.product
					? ([["Produit", WITHDRAWAL_PRODUCT_LABELS[review.product]]] as [string, string][])
					: []),
				...(review.purchaseDate
					? ([["Date d’achat", formatIsoDay(review.purchaseDate)]] as [string, string][])
					: []),
				...(review.purchaseReference
					? ([["Référence", review.purchaseReference]] as [string, string][])
					: []),
			]
		: [];

	const errorMessage = error ? (
		<p role="alert" className="m-0 text-sm text-red-600 dark:text-red-400">
			{error}
		</p>
	) : null;

	return (
		<main className="mx-auto w-full max-w-2xl px-4 py-8 text-zinc-900 sm:px-6 sm:py-12 dark:text-zinc-100">
			<h1 className="m-0 text-2xl font-bold sm:text-3xl">Renoncer au contrat</h1>
			<p className="mt-2 mb-8 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
				Vous disposez de 14 jours après votre achat pour vous rétracter, sans donner de motif. Les
				conditions sont détaillées aux articles 6 et 7 des{" "}
				<Link href="/cgv" className={linkClass}>
					conditions générales de vente
				</Link>
				.
			</p>

			{mutation.data ? (
				<div className="flex flex-col gap-3" aria-live="polite">
					<p className="m-0 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
						Votre déclaration est enregistrée : reçue le{" "}
						{formatParisDateTime(mutation.data.receivedAt)}.
					</p>
					<p className="m-0 text-sm">
						Numéro de demande : <span className="font-mono">{mutation.data.reference}</span>
					</p>
					{mutation.data.receiptStatus === "SENT" ? (
						<p className="m-0 text-sm">
							Un accusé de réception a été envoyé à {review?.email ?? "votre adresse e-mail"}.
						</p>
					) : mutation.data.receiptStatus === "PENDING" ? (
						<p className="m-0 text-sm">L’accusé de réception est en cours d’envoi.</p>
					) : (
						<div className="flex flex-col items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
							<p className="m-0">
								L’e-mail d’accusé de réception n’a pas pu être envoyé. Votre demande est bien
								enregistrée : notez son numéro, sa date et son heure, ou réessayez l’envoi.
							</p>
							<Button
								type="button"
								label="Renvoyer l’accusé"
								size="small"
								outlined
								loading={mutation.isPending}
								onClick={confirm}
							/>
						</div>
					)}
					{errorMessage}
				</div>
			) : review ? (
				<div className="flex flex-col gap-4">
					<h2 className="m-0 text-lg font-semibold">Vérifiez votre déclaration</h2>
					<p className="m-0 text-sm">Je vous notifie ma rétractation du contrat portant sur :</p>
					<dl className="m-0 flex flex-col gap-2 rounded-lg border border-zinc-200 p-4 text-sm dark:border-zinc-700">
						{summary.map(([label, value]) => (
							<div key={label} className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
								<dt className="text-zinc-500 sm:w-56 sm:shrink-0 dark:text-zinc-400">{label}</dt>
								<dd className="m-0 min-w-0 break-words">{value}</dd>
							</div>
						))}
					</dl>
					{errorMessage}
					<div className="flex flex-wrap gap-3">
						<Button
							type="button"
							label="Modifier"
							outlined
							disabled={mutation.isPending}
							onClick={() => {
								setError(null);
								setReview(null);
							}}
						/>
						<Button
							type="button"
							label="Confirmer la rétractation"
							loading={mutation.isPending}
							disabled={mutation.isPending}
							onClick={confirm}
						/>
					</div>
				</div>
			) : (
				<form className="auth-form flex flex-col gap-4" onSubmit={goToReview} noValidate>
					<div className="grid gap-4 sm:grid-cols-2">
						<div>
							<label htmlFor="withdrawal-first-name" className={labelClass}>
								Prénom
							</label>
							<InputText
								id="withdrawal-first-name"
								value={form.firstName}
								maxLength={80}
								autoComplete="given-name"
								onChange={(e) => patch({ firstName: e.target.value })}
								className="w-full"
							/>
						</div>
						<div>
							<label htmlFor="withdrawal-last-name" className={labelClass}>
								Nom
							</label>
							<InputText
								id="withdrawal-last-name"
								value={form.lastName}
								maxLength={80}
								autoComplete="family-name"
								onChange={(e) => patch({ lastName: e.target.value })}
								className="w-full"
							/>
						</div>
					</div>
					<div>
						<label htmlFor="withdrawal-email" className={labelClass}>
							E-mail pour recevoir l’accusé de réception
						</label>
						<InputText
							id="withdrawal-email"
							type="email"
							value={email}
							maxLength={254}
							autoComplete="email"
							onChange={(e) => {
								setEmailTouched(true);
								patch({ email: e.target.value });
							}}
							className="w-full"
						/>
					</div>

					{orders.length > 0 ? (
						<div>
							<label htmlFor="withdrawal-order" className={labelClass}>
								Achat concerné
							</label>
							<Dropdown
								inputId="withdrawal-order"
								value={form.orderId}
								options={[
									...orders.map((order) => ({
										value: order.id,
										label: `${order.productLabel} — ${formatEuros(order.amountCents)}, le ${formatIsoDay(parisIsoDay(order.paidAt))}`,
									})),
									{ value: OTHER_ORDER, label: "Un autre achat" },
								]}
								onChange={(e) => patch({ orderId: e.value as string })}
								className="w-full"
							/>
						</div>
					) : null}

					{selectedOrder ? null : (
						<>
							<div className="grid gap-4 sm:grid-cols-2">
								<div>
									<label htmlFor="withdrawal-product" className={labelClass}>
										Produit acheté
									</label>
									<Dropdown
										inputId="withdrawal-product"
										value={form.product}
										options={PRODUCT_OPTIONS}
										placeholder="Choisir"
										onChange={(e) => patch({ product: e.value as OrderKind })}
										className="w-full"
									/>
								</div>
								<div>
									<label htmlFor="withdrawal-date" className={labelClass}>
										Date d’achat
									</label>
									<InputText
										id="withdrawal-date"
										type="date"
										value={form.purchaseDate}
										onChange={(e) => patch({ purchaseDate: e.target.value })}
										className="w-full dark:[color-scheme:dark]"
									/>
								</div>
							</div>
							<div>
								<label htmlFor="withdrawal-reference" className={labelClass}>
									Référence de la commande (à défaut de produit et de date)
								</label>
								<InputText
									id="withdrawal-reference"
									value={form.purchaseReference}
									maxLength={200}
									onChange={(e) => patch({ purchaseReference: e.target.value })}
									className="w-full"
								/>
							</div>
						</>
					)}

					{errorMessage}
					<div>
						<Button type="submit" label="Continuer" />
					</div>
					<p className="m-0 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
						Rien n’est envoyé avant l’étape de confirmation. Vos informations servent uniquement à
						traiter cette demande.
					</p>
				</form>
			)}
		</main>
	);
};
