import { zodResolver } from "@hookform/resolvers/zod";
import type { AppRouter } from "@server/api/root";
import type { inferRouterOutputs } from "@trpc/server";
import { trpc } from "@utils/trpc";
import type { TemplateCv } from "@utils/trpc.types";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { Toast } from "primereact/toast";
import { type PropsWithChildren, useCallback, useEffect, useRef, useState } from "react";
import { type FieldErrors, FormProvider, type Resolver, useForm } from "react-hook-form";
import { useCvSlotCheckout } from "@/features/billing/useCvSlotCheckout";
import type { CvImportDraft } from "@/services/schemas/cvImportDraft.schema";
import { getClientErrorMessage, isTooManyRequestsError } from "@/utils/clientError";
import type { CvFormValues } from "../../../../services/schemas/cvSave.schema";
import { useLeaveGuard } from "../../hooks/useLeaveGuard";
import { mapCvToSaveInput, mapFormToSaveInput } from "../../mapCvToSaveInput";
import { applyTemplateToForm, switchTemplate } from "../../utils/applyTemplateToForm";
import { captureDownloadPreviews } from "../../utils/captureCvPreview";
import { createCvChangeTracker } from "../../utils/cvChangeTracker";
import { clearCvFormHistory, commitCvFormHistory } from "../../utils/cvFormHistoryCommit";
import { shouldRetryCvLoad } from "../../utils/cvLoadError";
import { fileToBase64 } from "../../utils/fileToBase64";
import { clearGuestCvDraft, loadGuestCvDraft, saveGuestCvDraft } from "../../utils/guestCvDraft";
import { clearTemplateCache } from "../../utils/templateCache";
import { CvLoadError } from "../CvLoadError";
import { useModelAndColorContext } from "../context/ModelAndColorContext";
import { DialogCvLimitReached } from "../dialog/DialogCvLimitReached";
import { DialogUnsavedChanges } from "../dialog/DialogUnsavedChanges";
import { CvFormHistoryProvider } from "./CvFormHistoryContext";
import { CvFormSaveProvider } from "./CvFormSaveContext";
import { DialogImportReview } from "./DialogImportReview";
import { DialogSelectModel } from "./DialogSelectModel";
import { DialogStartContent } from "./DialogStartContent";
import { formCvDefaultValue } from "./defaultValue";
import { applyImportDraftToForm } from "./mapImportDraftToCvDatas";
import { mapProfileToCvDatas } from "./mapProfileToCvDatas";
import { cvValidationSchema } from "./validationSchema";

type RouterOutputs = inferRouterOutputs<AppRouter>;
export type ProfileComplete = NonNullable<RouterOutputs["profile"]["completeMe"]>;

const isCvLimitError = (err: unknown) =>
	err instanceof Error && err.message.includes("Limite de CV atteinte");

interface FormCvProviderProps extends PropsWithChildren {
	idCv: string | null;
	template: string | null;
	color?: string | null;
}

function applyProfileToNext(next: CvFormValues, profile: ProfileComplete, model: TemplateCv) {
	next.photo = profile.photo ?? null;
	next.title = `CV - ${profile.firstName} ${profile.lastName}`;
	next.datas = {
		...next.datas,
		...mapProfileToCvDatas(profile, model),
	};
	return next;
}

export const FormCv = ({ children, idCv, template, color }: FormCvProviderProps) => {
	const { status } = useSession();
	const { modeles, colors } = useModelAndColorContext();
	const appliedFromUrl = useRef(false);
	const [visibleSelectModel, setVisibleSelectModel] = useState(false);
	/** Stub : source de contenu quand template déjà dans l’URL (`/cv/0?template=…`) */
	const [visibleStartContent, setVisibleStartContent] = useState(false);
	/** Draft Gemini — revue / apply */
	const [importDraft, setImportDraft] = useState<CvImportDraft | null>(null);
	/** Couvre file→base64 + API (isPending ne couvre que la mutation). */
	const [importBusy, setImportBusy] = useState(false);
	const [visibleLimitDialog, setVisibleLimitDialog] = useState(false);
	const [replacingCv, setReplacingCv] = useState(false);
	const [modelSelect, setModelSelect] = useState<TemplateCv>();
	const [draft, setDraft] = useState<CvFormValues | undefined>(undefined);
	const loadedStampRef = useRef<string | null>(null);
	const utils = trpc.useUtils();
	const {
		data: dataCv,
		error: loadError,
		refetch: reloadCv,
	} = trpc.cv.byId.useQuery(
		{ id: idCv as string },
		{ enabled: idCv !== "0", refetchOnMount: "always", retry: shouldRetryCvLoad },
	);
	const { data: userCvs, isLoading: loadingUserCvs } = trpc.cv.allByUser.useQuery(undefined, {
		enabled: visibleLimitDialog && status === "authenticated",
	});
	const needsTemplate =
		!!dataCv &&
		(dataCv.layoutGeneral == null || Object.keys(dataCv.layoutGeneral as object).length === 0);
	const { data: dataTemplate } = trpc.cvTemplate.findById.useQuery(
		{ id: dataCv?.templateId ?? "" },
		{ enabled: needsTemplate },
	);
	const router = useRouter();
	const saveCv = trpc.cv.save.useMutation();
	const setPreview = trpc.cv.setPreview.useMutation();
	/** Import en cours : `abort()` l’arrête, côté serveur compris. */
	const importAbort = useRef<AbortController | null>(null);
	useEffect(() => () => importAbort.current?.abort(), []);
	const toast = useRef<Toast>(null);
	const optionsProfile = [
		{ label: "Non", value: false },
		{ label: "Oui", value: true },
	];
	const [withProfileValue, setWithProfileValue] = useState(false);
	const { data: profile } = trpc.profile.completeMe.useQuery();

	const methods = useForm<CvFormValues>({
		resolver: zodResolver(cvValidationSchema) as Resolver<CvFormValues>,
		shouldFocusError: false, //! Régler l'erreur quand shouldFocus est à true
		mode: "onSubmit",
		defaultValues: formCvDefaultValue,
	});
	const {
		handleSubmit,
		// formState: { errors },
		reset,
		watch,
		getValues,
		setValue,
	} = methods;

	const watchAll = watch();

	const [tracker] = useState(() => createCvChangeTracker(getValues));
	/** Un brouillon écrit dans cette session continue d’être tenu à jour (même après annulation). */
	const draftWritten = useRef(false);

	/** Remplace le contenu par un CV chargé, vierge ou enregistré : rien à perdre à ce stade. */
	const resetClean = useCallback(
		(next: CvFormValues) => {
			reset(next);
			tracker.markClean();
			draftWritten.current = false;
		},
		[reset, tracker],
	);

	// Avant que l’interaction ne modifie le formulaire (phase de capture).
	useEffect(() => {
		const events = ["pointerdown", "keydown", "click", "input"] as const;
		for (const e of events) window.addEventListener(e, tracker.snapshot, true);
		return () => {
			for (const e of events) window.removeEventListener(e, tracker.snapshot, true);
		};
	}, [tracker]);

	/** Fenêtre de démarrage ouverte : le CV affiché derrière n’est pas encore celui de l’utilisateur. */
	const choosingStart = visibleSelectModel || visibleStartContent;

	/** Invité : garde le brouillon, sans jamais l’écraser par un CV que l’utilisateur n’a pas modifié. */
	const saveDraftIfChanged = () => {
		if (status !== "unauthenticated" || idCv !== "0" || choosingStart) return;
		if (!draftWritten.current && !tracker.hasChanges()) return;
		saveGuestCvDraft(getValues());
		draftWritten.current = true;
	};

	const { pendingUrl, stay, leave } = useLeaveGuard({
		shouldBlock: () => status === "authenticated" && !choosingStart && tracker.hasChanges(),
		onLeave: saveDraftIfChanged,
	});
	const [savingBeforeLeave, setSavingBeforeLeave] = useState(false);

	const showSuccess = () => {
		toast?.current?.show({
			severity: "success",
			summary: "Succès",
			detail: "Le CV a été sauvegardé avec succès",
			life: 3000,
		});
	};

	const showError = (detail?: string, summary = "Erreur") => {
		toast?.current?.show({
			severity: "error",
			summary,
			detail: detail || "Une erreur est survenue lors de la sauvegarde du CV",
			life: summary === "Assistant saturé" || summary === "Limite d’imports" ? 7000 : 4000,
		});
	};

	const cvSlotCheckout = useCvSlotCheckout(
		(detail) => showError(detail, "Paiement impossible"),
		() => {
			setVisibleLimitDialog(false);
			toast.current?.show({
				severity: "success",
				summary: "Emplacement ajouté",
				detail: "Vous pouvez maintenant enregistrer votre CV.",
				life: 5000,
			});
		},
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: relancé à chaque changement du formulaire
	useEffect(() => {
		const timeout = setTimeout(saveDraftIfChanged, 10000); // 10s après le dernier changement
		return () => clearTimeout(timeout);
	}, [watchAll, status, idCv, choosingStart]);

	useEffect(() => {
		if (idCv !== "0" || template) return;

		const oldDraft = loadGuestCvDraft();
		setDraft(oldDraft?.templateId ? oldDraft : undefined);
		setVisibleSelectModel(true); // toujours
	}, [idCv, template]);

	useEffect(() => {
		if (idCv !== "0" || !template || appliedFromUrl.current) return;
		if (!modeles.length) return;

		const model = modeles.find((m) => m.name === template);
		if (!model) {
			setVisibleSelectModel(true); // nom inconnu → dialog
			return;
		}
		appliedFromUrl.current = true;
		// Brouillon conservé et proposé dans DialogStartContent
		const oldDraft = loadGuestCvDraft();
		setDraft(oldDraft?.templateId ? oldDraft : undefined);
		clearTemplateCache();

		const next = switchTemplate(formCvDefaultValue, model, {
			updateModules: true,
		});
		if (color && next.layoutGeneral?.defaultStyles) {
			const fromUrl = colors.find((c) => c.name === color);
			if (fromUrl) {
				next.layoutGeneral.defaultStyles.primaryColor = fromUrl;
			}
		}
		// Profil / import : plus d’auto-apply — stub DialogStartContent à la place
		resetClean(next);
		clearCvFormHistory();
		setVisibleStartContent(true);
	}, [idCv, template, modeles, resetClean, color, colors]);

	useEffect(() => {
		if (!dataCv) return;
		if (needsTemplate && !dataTemplate) return; // attendre le template
		const stamp = `${dataCv.id}:${new Date(dataCv.updatedAt).toISOString()}`;
		if (loadedStampRef.current === stamp) return;
		// Même CV rafraîchi en arrière-plan : ne pas écraser ce que l’utilisateur est en train d’écrire.
		if (loadedStampRef.current?.startsWith(`${dataCv.id}:`) && tracker.hasChanges()) return;
		loadedStampRef.current = stamp;
		const base = mapCvToSaveInput(dataCv);
		resetClean(needsTemplate && dataTemplate ? applyTemplateToForm(base, dataTemplate) : base);
		clearCvFormHistory();
	}, [dataCv, dataTemplate, needsTemplate, resetClean, tracker]);

	const onSelectModel = (withProfile: boolean) => {
		if (modelSelect) {
			applyModelToForm(modelSelect, withProfile);
		}
	};

	const applyModelToForm = (
		model: TemplateCv,
		withProfile: boolean,
		opts?: { closeSelectModel?: boolean },
	) => {
		// L’ancien brouillon reste stocké tant que ce nouveau CV n’est pas modifié.
		clearTemplateCache();
		setDraft(undefined);
		const picked = getValues("layoutGeneral.defaultStyles.primaryColor");
		const next = switchTemplate(formCvDefaultValue, model, {
			updateModules: true,
		});
		if (next.layoutGeneral?.defaultStyles && picked) {
			next.layoutGeneral.defaultStyles.primaryColor = picked;
		}
		if (profile && withProfile) {
			applyProfileToNext(next, profile, model);
		}
		resetClean(next);
		if (opts?.closeSelectModel !== false) {
			setVisibleSelectModel(false);
		}
	};

	const onResumeDraft = () => {
		if (draft) {
			resetClean(draft);
			clearCvFormHistory();
			setVisibleSelectModel(false);
			setVisibleStartContent(false);
		}
	};

	const onStartContentChoose = (choice: "empty" | "profile") => {
		if (choice === "profile" && profile) {
			const current = getValues();
			const model =
				modeles.find((m) => m.id === current.templateId) ??
				modeles.find((m) => m.name === template);
			if (model) {
				const next = structuredClone(current);
				applyProfileToNext(next, profile, model);
				resetClean(next);
			}
		}
		setVisibleStartContent(false);
	};

	/**
	 * PDF → API → revue.
	 * Depuis DialogSelectModel : pose le modèle sans fermer la modal
	 * (sinon elle unmount avant l’appel Gemini).
	 */
	const onImportPdf = async (file: File, options?: { model?: TemplateCv }) => {
		if (status !== "authenticated") {
			showError("Connectez-vous pour importer un CV.");
			return;
		}
		if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
			showError("Seuls les fichiers PDF sont acceptés.");
			return;
		}
		if (file.size === 0) {
			showError("Fichier PDF invalide ou vide.");
			return;
		}
		setImportBusy(true);
		const abort = new AbortController();
		importAbort.current = abort;
		try {
			if (options?.model) {
				applyModelToForm(options.model, false, {
					closeSelectModel: false,
				});
			}
			const pdfBase64 = await fileToBase64(file);
			// Client direct : les mutations React Query n’acceptent pas de signal d’annulation.
			const result = await utils.client.ai.importCvFromPdf.mutate(
				{ pdfBase64 },
				{ signal: abort.signal },
			);
			setImportDraft(result.draft);
			setVisibleStartContent(false);
			setVisibleSelectModel(false);
		} catch (err) {
			if (abort.signal.aborted) return; // annulé par l’utilisateur
			const detail = getClientErrorMessage(err, "Échec de l’import du CV");
			const quotaHit = detail.includes("Limite d’imports");
			showError(
				detail,
				isTooManyRequestsError(err) ? "Assistant saturé" : quotaHit ? "Limite d’imports" : "Erreur",
			);
		} finally {
			setImportBusy(false);
		}
	};

	const onCancelImport = () => importAbort.current?.abort();

	const onImportPdfFromSelectModel = (file: File) => {
		if (!modelSelect) {
			showError("Choisissez un modèle avant d’importer.");
			return;
		}
		void onImportPdf(file, { model: modelSelect });
	};

	const onCancelImportReview = () => {
		setImportDraft(null);
	};

	/** Applique le draft Gemini dans le formulaire (template déjà posé). */
	const onConfirmImportReview = () => {
		if (!importDraft) return;
		const current = getValues();
		const model =
			modeles.find((m) => m.id === current.templateId) ?? modeles.find((m) => m.name === template);
		if (!model) {
			showError("Modèle introuvable — impossible d’appliquer l’import.");
			return;
		}
		commitCvFormHistory();
		const next = applyImportDraftToForm(current, importDraft, model);
		reset(next);
		setImportDraft(null);
		toast?.current?.show({
			severity: "success",
			summary: "Import appliqué",
			detail: "Les données extraites ont été injectées dans le CV.",
			life: 4000,
		});
	};

	const persistCv = async (cv: CvFormValues) => {
		const saved = await saveCv.mutateAsync(mapFormToSaveInput(cv));
		try {
			const { withLogo, withoutLogo } = await captureDownloadPreviews();
			if (withLogo && withoutLogo) {
				await setPreview.mutateAsync({
					cvId: saved.id,
					previewUrl: withLogo,
					previewUrlClean: withoutLogo,
				});
			}
		} catch (err) {
			// le save a déjà réussi — ne pas faire échouer la sauvegarde
			console.error("[setPreview] failed after save", err);
		}
		resetClean(mapCvToSaveInput(saved));
		loadedStampRef.current = `${saved.id}:${new Date(saved.updatedAt).toISOString()}`;
		clearCvFormHistory();
		utils.cv.byId.setData({ id: saved.id }, saved);
		await Promise.all([
			utils.cv.byId.invalidate({ id: saved.id }),
			utils.cv.allByUser.invalidate(),
			// Le premier CV enregistré offre un Mini
			utils.user.getDownloadStatus.invalidate(),
		]);
		// Enregistrer un CV existant ne concerne pas le brouillon d’un nouveau CV.
		if (idCv === "0") clearGuestCvDraft();
		clearTemplateCache();
		if (idCv !== saved.id) await router.replace(`/cv/${saved.id}`);
		showSuccess();
	};

	/** true si le CV est enregistré. */
	const onSubmit = async (cv: CvFormValues): Promise<boolean> => {
		try {
			await persistCv(cv);
			return true;
		} catch (err) {
			console.error(err);
			if (isCvLimitError(err)) {
				setVisibleLimitDialog(true);
				return false;
			}
			const message = getClientErrorMessage(err);
			showError(message);
			return false;
		}
	};

	const onReplaceExistingCv = async (targetCvId: string) => {
		setReplacingCv(true);
		try {
			setValue("cvId", targetCvId, { shouldDirty: true });
			await persistCv({ ...getValues(), cvId: targetCvId });
			setVisibleLimitDialog(false);
		} catch (err) {
			console.error(err);
			const message = getClientErrorMessage(err);
			showError(message);
		} finally {
			setReplacingCv(false);
		}
	};

	useEffect(() => {
		const handler = () => clearTemplateCache();
		window.addEventListener("pagehide", handler);
		return () => window.removeEventListener("pagehide", handler);
	}, []);

	const wasAuth = useRef(status === "authenticated");
	useEffect(() => {
		if (wasAuth.current && status === "unauthenticated") {
			clearGuestCvDraft();
			clearTemplateCache();
		}
		wasAuth.current = status === "authenticated";
	}, [status]);

	function flattenErrors(errors: FieldErrors, prefix = ""): string[] {
		const messages: string[] = [];
		for (const [key, value] of Object.entries(errors)) {
			if (!value) continue;
			const path = prefix ? `${prefix}.${key}` : key;
			if (typeof value === "object" && "message" in value && value.message) {
				messages.push(String(value.message));
			} else if (typeof value === "object") {
				messages.push(...flattenErrors(value as FieldErrors, path));
			}
		}
		return messages;
	}

	const showValidationErrors = (errors: FieldErrors) => {
		const messages = flattenErrors(errors);
		if (!messages.length) return;
		toast.current?.show({
			severity: "error",
			summary: "Champs à corriger",
			//   detail: messages.join("\n"),
			detail: (
				<ul className="m-0 pl-4 list-disc">
					{messages.map((m) => (
						<li key={m}>{m}</li>
					))}
				</ul>
			),
			life: 6000,
		});
	};

	/** Seul point d’entrée UI pour sauvegarder (bouton « Sauver votre CV »). */
	const requestSave = () => {
		void handleSubmit(async (cv) => {
			await onSubmit(cv);
		}, showValidationErrors)();
	};

	const onSaveAndLeave = async () => {
		setSavingBeforeLeave(true);
		let saved = false;
		await handleSubmit(async (cv) => {
			saved = await onSubmit(cv);
		}, showValidationErrors)();
		setSavingBeforeLeave(false);
		// Échec : on reste, le message ou la fenêtre de limite explique pourquoi.
		if (saved) await leave();
		else stay();
	};

	// Un CV déjà ouvert reste affiché si un rafraîchissement échoue : la saisie en cours est gardée.
	if (loadError && !dataCv) {
		return <CvLoadError error={loadError} onRetry={() => void reloadCv()} />;
	}

	return (
		<FormProvider {...methods}>
			<CvFormHistoryProvider>
				<CvFormSaveProvider value={{ requestSave }}>
					{/* preventDefault : bloque Entrée / boutons type=submit parasites */}
					<form onSubmit={(e) => e.preventDefault()}>
						{children}
						<Toast ref={toast} position="top-center" />
						<DialogSelectModel
							visible={visibleSelectModel}
							onHide={() => !importBusy && setVisibleSelectModel(false)}
							modelSelect={modelSelect}
							setModelSelect={setModelSelect}
							onSelectModel={onSelectModel}
							onResumeDraft={onResumeDraft}
							draft={draft}
							withProfileValue={withProfileValue}
							setWithProfileValue={setWithProfileValue}
							optionsProfile={optionsProfile}
							profile={profile ?? undefined}
							importing={importBusy}
							onImportPdf={onImportPdfFromSelectModel}
							onCancelImport={onCancelImport}
							onImportWithoutModel={() => showError("Choisissez un modèle avant d’importer un CV.")}
						/>
						{/* /cv/0?template=… — choix source. Import PDF → API. */}
						<DialogStartContent
							visible={visibleStartContent}
							onHide={() => !importBusy && setVisibleStartContent(false)}
							hasProfile={!!profile}
							hasDraft={!!draft}
							onResumeDraft={onResumeDraft}
							importing={importBusy}
							onChoose={onStartContentChoose}
							onImportPdf={onImportPdf}
							onCancelImport={onCancelImport}
						/>
						{/* Revue du draft puis apply. */}
						<DialogImportReview
							visible={!!importDraft}
							draft={importDraft}
							onHide={onCancelImportReview}
							onConfirm={onConfirmImportReview}
						/>
						<DialogUnsavedChanges
							visible={!!pendingUrl}
							saving={savingBeforeLeave}
							onStay={stay}
							onLeave={() => void leave()}
							onSaveAndLeave={() => void onSaveAndLeave()}
						/>
						<DialogCvLimitReached
							visible={visibleLimitDialog}
							onHide={() => setVisibleLimitDialog(false)}
							cvs={userCvs ?? []}
							loading={loadingUserCvs}
							replacing={replacingCv}
							onReplace={onReplaceExistingCv}
							slot={cvSlotCheckout.slot}
						/>
					</form>
				</CvFormSaveProvider>
			</CvFormHistoryProvider>
		</FormProvider>
	);
};
