import { OverlayPanel } from "primereact/overlaypanel";
import { type MouseEvent, useRef } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { MdCake } from "react-icons/md";
import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import { FieldNameHeader } from "@/features/cv-editor/utils/fields/fieldNameHeader";
import { useInputCvColor } from "@/features/cv-editor/utils/utilsCv/color";
import { useChangeTextFormat } from "@/features/cv-editor/utils/utilsCv/font";
import { GetAlignementHeader } from "@/features/cv-editor/utils/utilsCv/marge";
import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";
import { BIRTH_DATE_DISPLAY_OPTIONS, type BirthDateDisplay } from "@/services/schemas/enums";
import { formatBirthDateLine } from "@/utils/birthDate";

interface BirthDateCvInputProps {
	withIcon?: boolean;
	colorIcon?: string;
	textAlign?: "left" | "center" | "right";
}

/**
 * Âge ou date de naissance dans le header CV (masquée par défaut : RGPD).
 * Clic → overlay (mode d’affichage + date) ; ligne absente du PDF si masquée.
 */
export const BirthDateCvInput = ({
	withIcon,
	colorIcon,
	textAlign = "left",
}: BirthDateCvInputProps) => {
	const { watch, control } = useFormContext();
	const { setSelectModifInput, setSelectInputForm } = useCreateCvContext();
	const isPrint = useCvPrintChrome() != null;
	const op = useRef<OverlayPanel>(null);
	const iconAfter = textAlign === "right";

	const watchModelHeaderContent: BaseTextSettings = watch(FieldNameHeader.settingsContent);
	const birthDate = watch(FieldNameHeader.birthDate) as string | null | undefined;
	const display = (watch(FieldNameHeader.birthDateDisplay) ?? "none") as BirthDateDisplay;
	const line = formatBirthDateLine(birthDate, display);

	const textCss = useInputCvColor(watchModelHeaderContent?.colorSelect ?? "black");
	const iconColor = colorIcon ? `#${colorIcon}` : textCss ? `var(--${textCss})` : undefined;
	const { getSize, getWeight } = useChangeTextFormat({
		changeSize: "1px",
		model: watchModelHeaderContent,
	});

	// Icône masquée avec la ligne (affichage « Masquée » ou pas de date)
	const icon = withIcon && line ? <MdCake style={{ color: iconColor }} /> : null;

	const openEditor = (e: MouseEvent<HTMLButtonElement>) => {
		setSelectModifInput(FieldNameHeader.settingsContent);
		setSelectInputForm("");
		op.current?.toggle(e);
	};

	// PDF : rien si masquée ou sans date
	if (isPrint && !line) return null;

	return (
		<div
			className={`flex w-full ${GetAlignementHeader(textAlign)} gap-2 items-center`}
			data-cv-selectable
			{...(!line ? { "data-preview-ignore": "true" } : {})}
		>
			{!iconAfter && icon}
			<button
				type="button"
				onClick={openEditor}
				className="bg-transparent border-0 p-0 cursor-pointer min-w-10 text-left"
				style={{
					fontFamily: "inherit",
					fontSize: getSize(),
					fontWeight: getWeight(),
					textAlign,
					color: textCss ? `var(--${textCss})` : undefined,
					opacity: line ? 1 : 0.55,
					// Recentre le texte sur l'icône
					...(icon ? { position: "relative", top: "3px" } : {}),
				}}
			>
				{line || "Ajouter âge / naissance…"}
			</button>
			{iconAfter && icon}

			<OverlayPanel
				ref={op}
				className="cv-birth-date-overlay"
				style={{ minWidth: "280px", maxWidth: "360px" }}
			>
				<div className="flex flex-col gap-3 p-1">
					<label
						htmlFor="cv-birth-date"
						className="text-xs font-medium text-zinc-600 dark:text-zinc-400"
					>
						Date de naissance
					</label>
					<Controller
						name={FieldNameHeader.birthDate}
						control={control}
						render={({ field }) => (
							<input
								id="cv-birth-date"
								type="date"
								max={new Date().toISOString().slice(0, 10)}
								value={field.value ?? ""}
								onChange={(e) => field.onChange(e.target.value || null)}
								onBlur={field.onBlur}
								className="w-full rounded border border-zinc-300 bg-transparent px-2 py-1 text-sm dark:border-zinc-600"
							/>
						)}
					/>
					<span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
						Affichage sur ce CV
					</span>
					<Controller
						name={FieldNameHeader.birthDateDisplay}
						control={control}
						render={({ field }) => (
							<div className="flex flex-col gap-2">
								{BIRTH_DATE_DISPLAY_OPTIONS.map((opt) => (
									<label
										key={opt.value}
										htmlFor={`cv-birth-display-${opt.value}`}
										className="flex items-center gap-2 text-sm text-zinc-800 dark:text-zinc-200 cursor-pointer select-none"
									>
										<input
											id={`cv-birth-display-${opt.value}`}
											type="radio"
											name="cv-birth-display"
											value={opt.value}
											checked={(field.value ?? "none") === opt.value}
											onChange={() => field.onChange(opt.value)}
											className="h-4 w-4 cursor-pointer accent-[var(--primary-color)] dark:accent-[var(--primary-color-dark)]"
										/>
										<span>{opt.label}</span>
									</label>
								))}
							</div>
						)}
					/>
				</div>
			</OverlayPanel>
		</div>
	);
};
