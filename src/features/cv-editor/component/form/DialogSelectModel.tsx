import type { Color, TemplateCv } from "@utils/trpc.types";
import { Dialog, type DialogProps } from "primereact/dialog";
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useFormContext } from "react-hook-form";
import { useModelAndColorContext } from "../context/ModelAndColorContext";
import { Button } from "primereact/button";
import { RadioColorRhf } from "@/components/input/radio/RadioColorRhf";
import { trpc } from "@utils/trpc";
import type { CvFormValues } from "@/services/schemas/cvSave.schema";
import { SelectButton } from "primereact/selectbutton";
import { FieldNameLayoutGeneral } from "../../utils/fields/fieldNameLayoutGeneral";
import { templateDefaultStylesSchema } from "@/services/schemas/cvTemplate.schema";
import { Carousel } from "primereact/carousel";
import type { ProfileComplete } from "./FormCv";
import { ImportInProgress } from "./ImportInProgress";
import { useSession } from "next-auth/react";
import { isTemplateLocked } from "../../utils/isTemplateLocked";
import { TemplateCatalogBadges } from "@/components/badge/TemplateCatalogBadges";
import { TEMPLATE_STYLE_OPTIONS } from "@/utils/templateStyleCategory";
import type { TemplateStyleCategory } from "../../../../../generated/prisma/enums";

const OPTION_CELL_CLASS =
	"flex flex-col items-center justify-center gap-2 rounded-lg border border-zinc-200 px-3 py-3 text-center dark:border-zinc-700";

const CAROUSEL_RESPONSIVE = [
	{ breakpoint: "1100px", numVisible: 4, numScroll: 1 },
	{ breakpoint: "900px", numVisible: 3, numScroll: 1 },
	{ breakpoint: "640px", numVisible: 2, numScroll: 1 },
	{ breakpoint: "420px", numVisible: 1, numScroll: 1 },
];

interface DialogSelectModelProp extends DialogProps {
	modelSelect: TemplateCv | undefined;
	setModelSelect: Dispatch<SetStateAction<TemplateCv | undefined>>;
	onSelectModel: (withProfile: boolean) => void;
	draft: CvFormValues | undefined;
	onResumeDraft: () => void;
	withProfileValue: boolean;
	setWithProfileValue: Dispatch<SetStateAction<boolean>>;
	optionsProfile: { label: string; value: boolean }[];
	profile: ProfileComplete | undefined;
	importing?: boolean;
	onImportPdf?: (file: File) => void;
	onCancelImport?: () => void;
	/** Toast / feedback si import sans modèle sélectionné */
	onImportWithoutModel?: () => void;
}

export const DialogSelectModel = ({
	visible,
	onHide,
	modelSelect,
	setModelSelect,
	onSelectModel,
	draft,
	onResumeDraft,
	withProfileValue,
	setWithProfileValue,
	optionsProfile,
	profile,
	importing = false,
	onImportPdf,
	onCancelImport,
	onImportWithoutModel,
}: DialogSelectModelProp) => {
	const { status } = useSession();
	const { colors, modeles } = useModelAndColorContext();
	const { setValue, getValues } = useFormContext<CvFormValues>();
	const options = ["Reprendre brouillon", "Nouveau CV"];
	const [draftOption, setDraftOption] = useState<string | undefined>(undefined);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [styleFilter, setStyleFilter] = useState<TemplateStyleCategory>("CLASSIC");

	const [idModele, setIdModele] = useState("");
	const { data: dataTemplate } = trpc.cvTemplate.findById.useQuery(
		{ id: idModele },
		{ enabled: idModele !== "" },
	);

	const unlockedQuery = trpc.unlockedTemplate.findAll.useQuery(undefined, {
		enabled: status === "authenticated",
	});
	const unlockedIds = useMemo(
		() => new Set((unlockedQuery.data ?? []).map((u) => u.templateId)),
		[unlockedQuery.data],
	);

	// Dernière couleur posée automatiquement (défaut du modèle) : si la couleur du formulaire
	// en diffère, l'utilisateur l'a choisie lui-même et on ne l'écrase pas au changement de modèle.
	const autoColorName = useRef<string | undefined>(undefined);
	useEffect(() => {
		if (visible) {
			autoColorName.current = getValues(FieldNameLayoutGeneral.primaryColor)?.name;
		}
	}, [visible, getValues]);

	useEffect(() => {
		if (dataTemplate) {
			setModelSelect(dataTemplate as TemplateCv);
			const defaultStyles = templateDefaultStylesSchema.parse(dataTemplate.defaultStyles);
			const current = getValues(FieldNameLayoutGeneral.primaryColor);
			if (!current || current.name === autoColorName.current) {
				setValue(FieldNameLayoutGeneral.primaryColor, {
					name: defaultStyles.primaryColor.name,
					primary: defaultStyles.primaryColor.primary,
				});
				autoColorName.current = defaultStyles.primaryColor.name;
			}
		}
	}, [dataTemplate, setModelSelect, setValue, getValues]);

	const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		onImportPdf?.(file);
	};

	const footerTemplate = () => {
		return (
			<div className="w-full flex flex-col items-center gap-2">
				{modelSelect && isTemplateLocked(modelSelect, unlockedIds) ? (
					<p className="m-0 text-xs text-amber-600 dark:text-amber-400">
						Modèle premium — utilisable pour créer le CV, déblocage requis pour télécharger.
					</p>
				) : null}
				<Button
					className="resume-setup-modal__submit-button bg-primary hover:bg-primary-dark dark:bg-primary-dark dark:hover:bg-primary text-white dark:text-black font-semibold"
					label={
						draftOption === "Nouveau CV" || !draft
							? "Selectionner ce modèle"
							: "Charger le brouillon"
					}
					onClick={
						draftOption === "Nouveau CV" || !draft
							? () => onSelectModel(!!withProfileValue)
							: onResumeDraft
					}
					disabled={importing || ((draftOption === "Nouveau CV" || !draft) && !modelSelect)}
				/>
			</div>
		);
	};

	const itemTemplate = (model: TemplateCv) => {
		const locked = isTemplateLocked(model, unlockedIds);
		const selected = idModele === model.id;
		return (
			<button
				type="button"
				className="group w-full h-66 py-3 relative flex flex-col gap-2 items-center"
				onClick={() => !importing && setIdModele(model.id)}
				disabled={importing}
			>
				<div className="absolute top-4 right-6 z-10">
					<TemplateCatalogBadges
						isFeatured={model.isFeatured}
						isPremium={model.isPremium}
						locked={locked}
						size="sm"
					/>
				</div>
				<div
					className="h-60 w-44 flex justify-center cursor-pointer shadow-md"
					style={{
						backgroundImage: `url(/assets/img/${model.name}.png)`,
						backgroundSize: "cover",
						backgroundPosition: "top center",
						backgroundRepeat: "no-repeat",
						border: selected ? "solid 2px var(--primary-color)" : "solid 2px transparent",
					}}
				></div>
				<span className="pointer-events-none absolute bottom-3 left-1/2 w-44 -translate-x-1/2 truncate bg-black/65 py-1 text-center text-sm font-semibold text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
					{model.name}
				</span>
			</button>
		);
	};

	const filteredModeles = useMemo(
		() => modeles.filter((m) => m.styleCategory === styleFilter),
		[modeles, styleFilter],
	);

	const showNewCv = draftOption === "Nouveau CV" || !draft;

	return (
		<Dialog
			style={{ width: "1200px", maxWidth: "96vw" }}
			visible={visible}
			onHide={onHide}
			className="dialog-select-model"
			header="Modèle de votre CV"
			closable={false}
			footer={footerTemplate}
		>
			<div className="flex flex-col gap-4 py-4 text-zinc-900 dark:text-zinc-100">
				<input
					ref={fileInputRef}
					type="file"
					accept="application/pdf,.pdf"
					className="hidden"
					onChange={onFileChange}
				/>
				{draft ? (
					<div className="w-full flex flex-col md:flex-row justify-center items-center gap-2 md:gap-4">
						<p className="m-0 text-center font-semibold">
							Vous avez un CV en cours. Voulez-vous le reprendre ?
						</p>
						<SelectButton
							value={draftOption}
							onChange={(e) => setDraftOption(e.value)}
							options={options}
							disabled={importing}
						/>
					</div>
				) : null}
				{showNewCv ? (
					<>
						<div
							className={`grid grid-cols-1 gap-3 ${profile ? "md:grid-cols-3" : "md:grid-cols-2"}`}
						>
							{profile && (
								<div className={OPTION_CELL_CLASS}>
									<p className="m-0 font-semibold">Données de votre profil</p>
									<SelectButton
										value={withProfileValue}
										onChange={(e) => setWithProfileValue(!!e.value)}
										optionLabel="label"
										optionValue="value"
										options={optionsProfile}
										disabled={importing}
									/>
								</div>
							)}
							{!withProfileValue && (
								<div className={OPTION_CELL_CLASS}>
									<p className="m-0 font-semibold">Importer un CV existant (PDF)</p>
									<Button
										type="button"
										outlined={!importing}
										icon={importing ? "pi pi-spin pi-spinner" : "pi pi-upload"}
										label={importing ? "Import en cours…" : "Importer un CV"}
										disabled={importing}
										onClick={() => {
											if (!modelSelect) {
												onImportWithoutModel?.();
												return;
											}
											fileInputRef.current?.click();
										}}
										className="!text-zinc-700 dark:!text-zinc-200 !border-zinc-300 dark:!border-zinc-600"
									/>
									{importing ? <ImportInProgress onCancel={onCancelImport} /> : null}
								</div>
							)}
							<div className={OPTION_CELL_CLASS}>
								<p className="m-0 font-semibold">Couleur de votre CV</p>
								<div className="flex flex-wrap justify-center gap-2">
									{colors && colors.length > 0
										? colors.map((color: Color, index) => {
												return (
													<RadioColorRhf
														index={index}
														general={true}
														swatchSize="sm"
														className="col"
														key={color.name}
														name={FieldNameLayoutGeneral.primaryColor}
														color={`--${color.name}${color.primary}`}
														value={color}
													/>
												);
											})
										: null}
								</div>
							</div>
						</div>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="m-0 font-semibold">Choisissez un modèle pour votre CV :</p>
							<SelectButton
								value={styleFilter}
								onChange={(e) => e.value && setStyleFilter(e.value)}
								options={TEMPLATE_STYLE_OPTIONS}
								allowEmpty={false}
								pt={{ button: { className: "!px-2 !py-1 !text-xs" } }}
							/>
						</div>
						<Carousel
							value={filteredModeles}
							numScroll={1}
							numVisible={5}
							showIndicators={false}
							responsiveOptions={CAROUSEL_RESPONSIVE}
							itemTemplate={itemTemplate}
						/>
					</>
				) : null}
			</div>
		</Dialog>
	);
};
