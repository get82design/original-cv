import { trpc } from "@utils/trpc";
import Link from "next/link";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { Button } from "primereact/button";
import { Calendar } from "primereact/calendar";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { InputNumber } from "primereact/inputnumber";
import { InputText } from "primereact/inputtext";
import { Toast } from "primereact/toast";
import { useEffect, useRef, useState } from "react";
import { AppCard } from "@/components/card/AppCard";
import { TitleAppOne } from "@/components/title/TitleAppOne";
import type {
	AdminPromotionItem,
	PromotionState,
	PromotionTargetKind,
} from "@/services/admin/adminPromotionService";
import { getClientErrorMessage } from "@/utils/clientError";

type Scope = AdminPromotionItem["scope"];
type DiscountType = AdminPromotionItem["discountType"];

const SCOPE_OPTIONS: { label: string; value: Scope }[] = [
	{ label: "Article (un pack, un modèle ou l'emplacement)", value: "ITEM" },
	{ label: "Tout le site (promo automatique)", value: "SITE" },
	{ label: "Code promo saisi au paiement", value: "CODE" },
];

const SCOPE_LABEL: Record<Scope, string> = { ITEM: "Article", SITE: "Site", CODE: "Code" };

const KIND_LABEL: Record<PromotionTargetKind, string> = {
	CREDIT_PACK: "Packs de crédits",
	TEMPLATE_UNLOCK: "Modèles premium",
	CV_SLOT: "Emplacement CV",
};

const STATE_LABEL: Record<PromotionState, { label: string; className: string }> = {
	ACTIVE: { label: "Active", className: "text-emerald-700 dark:text-emerald-400" },
	SCHEDULED: { label: "Programmée", className: "text-sky-700 dark:text-sky-400" },
	EXPIRED: { label: "Expirée", className: "text-zinc-500" },
	INACTIVE: { label: "Désactivée", className: "text-zinc-500" },
};

function formatEuros(cents: number) {
	return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}

function formatDate(d: Date | string | null) {
	if (!d) return "—";
	return new Date(d).toLocaleString("fr-FR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

function discountLabel(p: Pick<AdminPromotionItem, "discountType" | "discountValue">) {
	return p.discountType === "PERCENT"
		? `−${p.discountValue} %`
		: `−${formatEuros(p.discountValue)}`;
}

function targetLabel(p: AdminPromotionItem) {
	if (!p.targetKind) return "Tout le catalogue payant";
	const kind = KIND_LABEL[p.targetKind];
	if (!p.targetId) return `${kind} (tous)`;
	return `${kind} · ${p.targetLabel ?? p.targetId}`;
}

type Draft = {
	id: string | null;
	scope: Scope;
	name: string;
	discountType: DiscountType;
	/** % ou euros (converti en centimes à l'envoi) */
	discountValue: number | null;
	targetKind: PromotionTargetKind | null;
	targetId: string | null;
	code: string;
	startsAt: Date | null;
	endsAt: Date | null;
	maxRedemptions: number | null;
	maxPerUser: number | null;
};

const EMPTY_DRAFT: Draft = {
	id: null,
	scope: "SITE",
	name: "",
	discountType: "PERCENT",
	discountValue: null,
	targetKind: null,
	targetId: null,
	code: "",
	startsAt: null,
	endsAt: null,
	maxRedemptions: null,
	maxPerUser: null,
};

function draftFrom(p: AdminPromotionItem): Draft {
	return {
		id: p.id,
		scope: p.scope,
		name: p.name,
		discountType: p.discountType,
		discountValue: p.discountType === "PERCENT" ? p.discountValue : p.discountValue / 100,
		targetKind: p.targetKind,
		targetId: p.targetId,
		code: p.code ?? "",
		startsAt: p.startsAt ? new Date(p.startsAt) : null,
		endsAt: p.endsAt ? new Date(p.endsAt) : null,
		maxRedemptions: p.maxRedemptions,
		maxPerUser: p.maxPerUser,
	};
}

export function AdminPromotionsPage() {
	const router = useRouter();
	const toast = useRef<Toast>(null);
	const { data: session, status } = useSession();
	const isAdmin = session?.user?.role === "ADMIN";
	const enabled = status === "authenticated" && isAdmin;
	const utils = trpc.useUtils();

	const listQuery = trpc.admin.listPromotions.useQuery(undefined, { enabled });
	const packsQuery = trpc.admin.listCreditPacks.useQuery(undefined, { enabled });
	const templatesQuery = trpc.admin.listTemplates.useQuery(
		{ isPremium: true, pageSize: 50 },
		{ enabled },
	);

	const [draft, setDraft] = useState<Draft | null>(null);
	const [formError, setFormError] = useState<string | null>(null);

	useEffect(() => {
		if (status === "loading") return;
		if (status !== "authenticated" || !isAdmin) void router.replace("/");
	}, [status, isAdmin, router]);

	const onDone = async () => {
		await utils.admin.listPromotions.invalidate();
		setDraft(null);
		setFormError(null);
	};
	const onError = (err: unknown) =>
		setFormError(getClientErrorMessage(err, "Enregistrement impossible"));
	const createMutation = trpc.admin.createPromotion.useMutation({ onSuccess: onDone, onError });
	const updateMutation = trpc.admin.updatePromotion.useMutation({ onSuccess: onDone, onError });
	const toggleMutation = trpc.admin.updatePromotion.useMutation({
		onSuccess: () => utils.admin.listPromotions.invalidate(),
		onError: (err) =>
			toast.current?.show({
				severity: "error",
				summary: getClientErrorMessage(err, "Action impossible"),
				life: 4000,
			}),
	});
	const saving = createMutation.isPending || updateMutation.isPending;

	const save = () => {
		if (!draft) return;
		setFormError(null);
		if (draft.discountValue == null) {
			setFormError("Indiquez la valeur de la remise");
			return;
		}
		const common = {
			name: draft.name,
			discountType: draft.discountType,
			discountValue:
				draft.discountType === "PERCENT"
					? draft.discountValue
					: Math.round(draft.discountValue * 100),
			targetKind: draft.targetKind,
			targetId: draft.targetId,
			startsAt: draft.startsAt,
			endsAt: draft.endsAt,
			maxRedemptions: draft.maxRedemptions,
			maxPerUser: draft.maxPerUser,
		};
		if (draft.id) {
			updateMutation.mutate({
				id: draft.id,
				...common,
				...(draft.scope === "CODE" ? { code: draft.code } : {}),
			});
		} else {
			createMutation.mutate({
				scope: draft.scope,
				...common,
				...(draft.scope === "CODE" ? { code: draft.code } : {}),
			});
		}
	};

	if (status === "loading") {
		return (
			<div className="mx-auto max-w-6xl px-4 py-10">
				<p className="text-sm text-zinc-500">Chargement…</p>
			</div>
		);
	}
	if (!enabled) {
		return (
			<div className="mx-auto max-w-6xl px-4 py-10">
				<p className="text-sm text-zinc-500">Accès réservé aux admins.</p>
			</div>
		);
	}

	const items = listQuery.data ?? [];
	const kindOptions: { label: string; value: PromotionTargetKind | null }[] = [
		...(draft?.scope === "ITEM" ? [] : [{ label: "Tout le catalogue payant", value: null }]),
		...(Object.keys(KIND_LABEL) as PromotionTargetKind[]).map((k) => ({
			label: KIND_LABEL[k],
			value: k,
		})),
	];
	const targetOptions =
		draft?.targetKind === "CREDIT_PACK"
			? (packsQuery.data ?? []).map((p) => ({ label: p.name, value: p.id }))
			: draft?.targetKind === "TEMPLATE_UNLOCK"
				? (templatesQuery.data?.items ?? []).map((t) => ({ label: t.name, value: t.id }))
				: [];
	const needsTargetId =
		draft?.targetKind === "CREDIT_PACK" || draft?.targetKind === "TEMPLATE_UNLOCK";

	return (
		<div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
			<Toast ref={toast} />
			<div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<Link
						href="/admin"
						className="mb-2 inline-block text-xs text-zinc-500 hover:text-primary dark:hover:text-primary-dark"
					>
						← Dashboard
					</Link>
					<TitleAppOne
						firstPart="Admin"
						secondPart="Promotions"
						withSpace
						classNameSize="text-3xl sm:text-4xl"
					/>
				</div>
				<Button
					type="button"
					label="Nouvelle promotion"
					icon="pi pi-plus"
					onClick={() => {
						setFormError(null);
						setDraft({ ...EMPTY_DRAFT });
					}}
				/>
			</div>

			<p className="mb-4 text-sm text-zinc-500 dark:text-zinc-400">
				Une seule promo par commande : la plus avantageuse entre la promo automatique (article /
				site) et le code saisi. Les prix sont toujours calculés côté serveur.
			</p>

			<AppCard className="overflow-x-auto !p-0">
				<table className="w-full min-w-[60rem] border-collapse text-left text-sm">
					<thead>
						<tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-400">
							<th className="px-4 py-3 font-semibold">Promotion</th>
							<th className="px-3 py-3 font-semibold">Remise</th>
							<th className="px-3 py-3 font-semibold">Périmètre</th>
							<th className="px-3 py-3 font-semibold">Période</th>
							<th className="px-3 py-3 font-semibold">Utilisations</th>
							<th className="px-3 py-3 font-semibold">Impact</th>
							<th className="px-3 py-3 font-semibold">État</th>
							<th className="px-3 py-3 font-semibold" />
						</tr>
					</thead>
					<tbody>
						{listQuery.isLoading ? (
							<tr>
								<td colSpan={8} className="px-4 py-8 text-center text-zinc-500">
									Chargement…
								</td>
							</tr>
						) : items.length === 0 ? (
							<tr>
								<td colSpan={8} className="px-4 py-8 text-center text-zinc-500">
									Aucune promotion.
								</td>
							</tr>
						) : (
							items.map((p) => {
								const state = STATE_LABEL[p.state];
								return (
									<tr key={p.id} className="border-b border-zinc-100 dark:border-zinc-800">
										<td className="px-4 py-3">
											<p className="m-0 font-medium text-zinc-800 dark:text-zinc-200">{p.name}</p>
											<p className="m-0 text-xs text-zinc-500">
												{SCOPE_LABEL[p.scope]}
												{p.code ? (
													<span className="ml-1 rounded bg-zinc-100 px-1.5 py-0.5 font-mono dark:bg-zinc-800">
														{p.code}
													</span>
												) : null}
											</p>
										</td>
										<td className="px-3 py-3 whitespace-nowrap font-medium">{discountLabel(p)}</td>
										<td className="px-3 py-3 text-xs text-zinc-600 dark:text-zinc-400">
											{targetLabel(p)}
										</td>
										<td className="px-3 py-3 text-xs whitespace-nowrap text-zinc-500">
											{formatDate(p.startsAt)}
											<span className="block">→ {formatDate(p.endsAt)}</span>
										</td>
										<td className="px-3 py-3 text-xs text-zinc-600 dark:text-zinc-400">
											{p.stats.redemptions}
											{p.maxRedemptions != null ? ` / ${p.maxRedemptions}` : ""}
											{p.maxPerUser != null ? (
												<span className="block text-zinc-500">max {p.maxPerUser} / compte</span>
											) : null}
										</td>
										<td className="px-3 py-3 text-xs text-zinc-600 dark:text-zinc-400">
											{p.stats.paidOrders} payée{p.stats.paidOrders > 1 ? "s" : ""}
											<span className="block text-zinc-500">
												−{formatEuros(p.stats.discountCents)} · {formatEuros(p.stats.revenueCents)}{" "}
												encaissés
											</span>
										</td>
										<td className={`px-3 py-3 text-xs font-medium ${state.className}`}>
											{state.label}
										</td>
										<td className="px-3 py-3 whitespace-nowrap">
											<Button
												type="button"
												icon="pi pi-pencil"
												text
												size="small"
												aria-label="Modifier"
												onClick={() => {
													setFormError(null);
													setDraft(draftFrom(p));
												}}
											/>
											<Button
												type="button"
												label={p.isActive ? "Désactiver" : "Activer"}
												text
												size="small"
												loading={toggleMutation.isPending && toggleMutation.variables?.id === p.id}
												disabled={toggleMutation.isPending}
												onClick={() => toggleMutation.mutate({ id: p.id, isActive: !p.isActive })}
											/>
										</td>
									</tr>
								);
							})
						)}
					</tbody>
				</table>
			</AppCard>

			<Dialog
				visible={draft !== null}
				onHide={() => !saving && setDraft(null)}
				header={draft?.id ? "Modifier la promotion" : "Nouvelle promotion"}
				className="dialog-admin-promotion"
				style={{ width: "560px", maxWidth: "94vw" }}
			>
				{draft ? (
					<div className="flex flex-col gap-3 p-1">
						<div>
							<label htmlFor="promo-scope" className="mb-1 block text-xs text-zinc-500">
								Type
							</label>
							<Dropdown
								panelClassName="admin-dropdown-panel"
								inputId="promo-scope"
								value={draft.scope}
								options={SCOPE_OPTIONS}
								optionLabel="label"
								optionValue="value"
								disabled={draft.id !== null}
								onChange={(e) =>
									setDraft({
										...draft,
										scope: e.value as Scope,
										targetKind:
											e.value === "ITEM" ? (draft.targetKind ?? "CREDIT_PACK") : draft.targetKind,
									})
								}
								className="w-full"
							/>
						</div>
						<div>
							<label htmlFor="promo-name" className="mb-1 block text-xs text-zinc-500">
								Nom (affiché au client)
							</label>
							<InputText
								id="promo-name"
								value={draft.name}
								maxLength={120}
								onChange={(e) => setDraft({ ...draft, name: e.target.value })}
								className="w-full"
							/>
						</div>
						{draft.scope === "CODE" ? (
							<div>
								<label htmlFor="promo-code" className="mb-1 block text-xs text-zinc-500">
									Code (lettres, chiffres, - et _)
								</label>
								<InputText
									id="promo-code"
									value={draft.code}
									maxLength={40}
									onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
									className="w-full font-mono"
								/>
							</div>
						) : null}
						<div className="flex gap-3">
							<div className="w-40">
								<label htmlFor="promo-dtype" className="mb-1 block text-xs text-zinc-500">
									Remise
								</label>
								<Dropdown
									panelClassName="admin-dropdown-panel"
									inputId="promo-dtype"
									value={draft.discountType}
									options={[
										{ label: "Pourcentage", value: "PERCENT" },
										{ label: "Montant fixe", value: "AMOUNT" },
									]}
									optionLabel="label"
									optionValue="value"
									onChange={(e) =>
										setDraft({
											...draft,
											discountType: e.value as DiscountType,
											discountValue: null,
										})
									}
									className="w-full"
								/>
							</div>
							<div className="flex-1">
								<label htmlFor="promo-value" className="mb-1 block text-xs text-zinc-500">
									{draft.discountType === "PERCENT" ? "Pourcentage (1–100)" : "Montant (€)"}
								</label>
								<InputNumber
									inputId="promo-value"
									value={draft.discountValue}
									onValueChange={(e) => setDraft({ ...draft, discountValue: e.value ?? null })}
									{...(draft.discountType === "PERCENT"
										? { min: 1, max: 100, suffix: " %" }
										: { min: 0.01, max: 1000, mode: "currency", currency: "EUR", locale: "fr-FR" })}
									className="w-full"
									inputClassName="w-full"
								/>
							</div>
						</div>
						<div className="flex gap-3">
							<div className="flex-1">
								<label htmlFor="promo-kind" className="mb-1 block text-xs text-zinc-500">
									Périmètre
								</label>
								<Dropdown
									panelClassName="admin-dropdown-panel"
									inputId="promo-kind"
									value={draft.targetKind}
									options={kindOptions}
									optionLabel="label"
									optionValue="value"
									onChange={(e) =>
										setDraft({
											...draft,
											targetKind: e.value as PromotionTargetKind | null,
											targetId: null,
										})
									}
									className="w-full"
								/>
							</div>
							{needsTargetId ? (
								<div className="flex-1">
									<label htmlFor="promo-target" className="mb-1 block text-xs text-zinc-500">
										{draft.scope === "ITEM" ? "Article" : "Article (optionnel)"}
									</label>
									<Dropdown
										panelClassName="admin-dropdown-panel"
										inputId="promo-target"
										value={draft.targetId}
										options={targetOptions}
										optionLabel="label"
										optionValue="value"
										showClear={draft.scope !== "ITEM"}
										filter
										placeholder="Tous"
										onChange={(e) =>
											setDraft({ ...draft, targetId: (e.value as string | null) ?? null })
										}
										className="w-full"
									/>
								</div>
							) : null}
						</div>
						<div className="flex gap-3">
							<div className="flex-1">
								<label htmlFor="promo-start" className="mb-1 block text-xs text-zinc-500">
									Début (optionnel)
								</label>
								<Calendar
									panelClassName="admin-calendar-panel"
									inputId="promo-start"
									value={draft.startsAt}
									onChange={(e) =>
										setDraft({ ...draft, startsAt: (e.value as Date | null) ?? null })
									}
									showTime
									hourFormat="24"
									dateFormat="dd/mm/yy"
									showButtonBar
									className="w-full"
									inputClassName="w-full text-sm"
								/>
							</div>
							<div className="flex-1">
								<label htmlFor="promo-end" className="mb-1 block text-xs text-zinc-500">
									Fin (optionnel)
								</label>
								<Calendar
									panelClassName="admin-calendar-panel"
									inputId="promo-end"
									value={draft.endsAt}
									onChange={(e) => setDraft({ ...draft, endsAt: (e.value as Date | null) ?? null })}
									showTime
									hourFormat="24"
									dateFormat="dd/mm/yy"
									showButtonBar
									className="w-full"
									inputClassName="w-full text-sm"
								/>
							</div>
						</div>
						<div className="flex gap-3">
							<div className="flex-1">
								<label htmlFor="promo-max" className="mb-1 block text-xs text-zinc-500">
									Plafond global (optionnel)
								</label>
								<InputNumber
									inputId="promo-max"
									value={draft.maxRedemptions}
									onValueChange={(e) => setDraft({ ...draft, maxRedemptions: e.value ?? null })}
									min={1}
									useGrouping={false}
									className="w-full"
									inputClassName="w-full"
								/>
							</div>
							<div className="flex-1">
								<label htmlFor="promo-peruser" className="mb-1 block text-xs text-zinc-500">
									Plafond par compte (optionnel)
								</label>
								<InputNumber
									inputId="promo-peruser"
									value={draft.maxPerUser}
									onValueChange={(e) => setDraft({ ...draft, maxPerUser: e.value ?? null })}
									min={1}
									useGrouping={false}
									className="w-full"
									inputClassName="w-full"
								/>
							</div>
						</div>
						{formError ? (
							<p className="m-0 text-xs text-red-600 dark:text-red-400">{formError}</p>
						) : null}
						<div className="flex justify-end gap-2">
							<Button
								type="button"
								label="Annuler"
								text
								disabled={saving}
								onClick={() => setDraft(null)}
							/>
							<Button type="button" label="Enregistrer" loading={saving} onClick={save} />
						</div>
					</div>
				) : null}
			</Dialog>
		</div>
	);
}
