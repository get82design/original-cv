import { Checkbox } from "primereact/checkbox";
import { Dropdown } from "primereact/dropdown";
import { useFormContext } from "react-hook-form";
import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";
import {
	SECONDARY_FONT_CATALOG,
	type SecondaryFontSlug,
	type SecondaryFontTarget,
} from "@/features/cv-editor/utils/utilsCv/font";
import { getTemplateCapabilities } from "@/services/commons/premiumOptions";
import { useModelAndColorContext } from "../../context/ModelAndColorContext";

type FontOption = { name: string; value: SecondaryFontSlug };

const options: FontOption[] = (Object.keys(SECONDARY_FONT_CATALOG) as SecondaryFontSlug[]).map(
	(value) => ({ name: SECONDARY_FONT_CATALOG[value].label, value }),
);

const TARGETS: { value: SecondaryFontTarget; label: string }[] = [
	{ value: "headerTitle", label: "Nom" },
	{ value: "headerSubTitle", label: "Sous-titre" },
	{ value: "sectionTitle", label: "Titres de sections" },
];

const fontOptionTemplate = (option: FontOption | null) =>
	option ? (
		<span
			className="block w-full pl-1"
			style={{ fontFamily: `var(${SECONDARY_FONT_CATALOG[option.value].cssVar})` }}
		>
			{option.name}
		</span>
	) : (
		<span>Aucune</span>
	);

/** Option premium : une deuxième police, appliquée seulement aux rôles cochés (jamais au corps). */
export const GeneralSecondaryFont = () => {
	const { watch, setValue } = useFormContext();
	const { modeles } = useModelAndColorContext();
	const templateId = watch("templateId") as string | undefined;
	const model = modeles.find((m) => m.id === templateId);
	const allowed = model ? getTemplateCapabilities(model).includes("secondaryFont") : false;

	const secondaryFont = watch(FieldNameLayoutGeneral.secondaryFont) as
		| SecondaryFontSlug
		| undefined;
	const targets =
		(watch(FieldNameLayoutGeneral.secondaryFontTargets) as SecondaryFontTarget[] | undefined) ?? [];

	if (!allowed) {
		return (
			<div className="flex gap-3 items-center opacity-70">
				<p className="my-0 font-semibold text-xs shrink-0">
					<i className="pi pi-lock mr-1 text-[0.65rem]" aria-hidden />
					Police des titres
				</p>
				<p className="my-0 text-xs text-zinc-500 dark:text-zinc-400">
					Réservée aux modèles premium
				</p>
			</div>
		);
	}

	const onFontChange = (next: SecondaryFontSlug | null | undefined) => {
		if (!next) {
			setValue(FieldNameLayoutGeneral.secondaryFont, undefined, { shouldDirty: true });
			setValue(FieldNameLayoutGeneral.secondaryFontTargets, undefined, { shouldDirty: true });
			return;
		}
		setValue(FieldNameLayoutGeneral.secondaryFont, next, { shouldDirty: true });
		if (targets.length === 0) {
			setValue(FieldNameLayoutGeneral.secondaryFontTargets, ["sectionTitle"], {
				shouldDirty: true,
			});
		}
	};

	const toggleTarget = (target: SecondaryFontTarget, checked: boolean) => {
		const next = checked ? [...new Set([...targets, target])] : targets.filter((t) => t !== target);
		setValue(FieldNameLayoutGeneral.secondaryFontTargets, next, { shouldDirty: true });
	};

	return (
		<div className="flex flex-col gap-1">
			<div className="flex gap-3 items-center">
				<p className="my-0 font-semibold text-xs shrink-0">Police des titres</p>
				<Dropdown
					inputId={FieldNameLayoutGeneral.secondaryFont}
					value={secondaryFont ?? null}
					options={options}
					optionLabel="name"
					optionValue="value"
					onChange={(e) => onFontChange(e.value as SecondaryFontSlug | null)}
					showClear
					placeholder="Aucune"
					className="w-full cv-font-select p-inputtext-sm text-xs"
					appendTo="self"
					itemTemplate={fontOptionTemplate}
					valueTemplate={fontOptionTemplate}
					pt={{
						root: { className: "text-xs" },
						item: { className: "cv-font-select-item" },
					}}
				/>
			</div>
			{secondaryFont ? (
				<div className="flex flex-wrap gap-x-4 gap-y-1 pl-1">
					{TARGETS.map((t) => (
						<div key={t.value} className="flex items-center gap-1.5 text-xs">
							<Checkbox
								inputId={`secondary-font-${t.value}`}
								checked={targets.includes(t.value)}
								onChange={(e) => toggleTarget(t.value, !!e.checked)}
							/>
							<label htmlFor={`secondary-font-${t.value}`}>{t.label}</label>
						</div>
					))}
				</div>
			) : null}
		</div>
	);
};
