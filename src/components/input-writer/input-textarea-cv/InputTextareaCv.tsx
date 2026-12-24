import { useMediaQuery } from "@utils/useWindowWidth";
import { InputTextarea, type InputTextareaProps } from "primereact/inputtextarea";
import { OverlayPanel } from "primereact/overlaypanel";
import { useLayoutEffect, useRef } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { ModifSelectInput } from "@/features/cv-editor/component/custom-cv-input/ModifSelectInput";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import { isPrintEmpty } from "@/features/cv-editor/print/isPrintEmpty";
import { useInputCvColor } from "@/features/cv-editor/utils/utilsCv/color";
import { useChangeTextFormat } from "@/features/cv-editor/utils/utilsCv/font";
import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";
import { cvInputTextWidth } from "../input-text-cv/cvInputTextWidth";
import { toSingleLine } from "./toSingleLine";

interface DataInputProps {
	model: BaseTextSettings;
	changeSize: "1px" | "2px" | "4px";
}

interface TextareaRhfProps extends InputTextareaProps {
	name: string;
	label?: string;
	className?: string;
	dataInput: DataInputProps;
	textColor?: string;
	textAlign: "left" | "right" | "center" | "justify" | undefined;
	/** Autorise Entrée pour un vrai retour à la ligne (défaut : Shift+Entrée). */
	allowNewline?: boolean;
	/**
	 * Champ d’une ligne (e-mail, entreprise…) : même hauteur qu’un InputTextCv, aucun saut de ligne
	 * saisi, mais un texte trop long passe à la ligne au lieu d’être coupé.
	 */
	singleLine?: boolean;
	/**
	 * Largeur au contenu, dans la limite du parent (sinon toute la largeur) :
	 * - `text` : largeur réelle du texte ;
	 * - `ch` : largeur estimée au nombre de caractères, comme InputTextCv.
	 */
	fitContent?: "text" | "ch";
}

/** Event name to force a height recalc (e.g. after gallery scale is ready). */
export const CV_TEXTAREA_RECALC_EVENT = "cv-textarea-recalc";

export function fitTextareaHeight(el: HTMLTextAreaElement) {
	if (el.getBoundingClientRect().width <= 0) return false;
	el.style.height = "auto";
	el.style.height = `${el.scrollHeight}px`;
	return true;
}

export function remesureTextareas(root: ParentNode) {
	root.querySelectorAll("textarea").forEach((node) => {
		fitTextareaHeight(node as HTMLTextAreaElement);
	});
}

export const TextareaCv = ({
	name,
	className,
	dataInput,
	textColor = "000000",
	textAlign,
	allowNewline = false,
	singleLine = false,
	fitContent,
	onFocus,
	onBlur,
	...props
}: TextareaRhfProps) => {
	const ref = useRef<HTMLTextAreaElement>(null);
	const wrapperRef = useRef<HTMLSpanElement>(null);
	const op = useRef<OverlayPanel>(null);
	const { control, watch } = useFormContext();
	const color = useInputCvColor(textColor);
	const { getSize, getWeight } = useChangeTextFormat(dataInput);
	const isLg = useMediaQuery("(min-width: 1024px)");
	const isMd = useMediaQuery("(min-width: 768px)");
	const isPrint = useCvPrintChrome() != null;
	const watchedValue = watch(name);
	const fontSize = getSize();
	const fontWeight = getWeight();

	useLayoutEffect(() => {
		const wrapper = wrapperRef.current;
		// Pas `ref` : PrimeReact ne le renseigne qu'après cet effet. Sans ajustement immédiat,
		// la pagination mesure une seule ligne à chaque remontage et oscille entre deux pages.
		const el = wrapper?.querySelector("textarea");
		if (!el || !wrapper) return;

		el.style.setProperty("--placeholder-color", `var(--${color})`);

		let raf = 0;
		let cancelled = false;

		const fitHeight = () => {
			if (cancelled) return;
			if (!fitTextareaHeight(el)) {
				raf = requestAnimationFrame(fitHeight);
			}
		};

		fitHeight();
		const ro = new ResizeObserver(fitHeight);
		ro.observe(wrapper);
		window.addEventListener(CV_TEXTAREA_RECALC_EVENT, fitHeight);

		return () => {
			cancelled = true;
			cancelAnimationFrame(raf);
			ro.disconnect();
			window.removeEventListener(CV_TEXTAREA_RECALC_EVENT, fitHeight);
		};
	}, [color]);

	// PDF : pas de placeholder ni de trou pour un champ vide
	if (isPrint && isPrintEmpty(watchedValue)) return null;

	return (
		<span
			ref={wrapperRef}
			className={`${fitContent ? "max-w-full" : "w-full"} ${singleLine ? "block min-w-0 [&_textarea]:block" : ""} ${className}`}
		>
			{/* < md : le panneau est affiché sous le CV (CvMobileModifPanel) */}
			{isMd && !isLg && (
				<OverlayPanel style={{ minWidth: "450px" }} ref={op}>
					<ModifSelectInput />
				</OverlayPanel>
			)}
			<Controller
				name={name}
				control={control}
				render={({ field, fieldState }) => (
					<>
						<InputTextarea
							{...field}
							{...props}
							onChange={
								singleLine ? (e) => field.onChange(toSingleLine(e.target.value)) : field.onChange
							}
							id={name}
							rows={1}
							// Repli de largeur pour un navigateur sans `field-sizing` (ignoré par les autres)
							cols={
								fitContent === "text"
									? Math.max(String(field.value ?? "").length, props.placeholder?.length ?? 0, 1) +
										1
									: undefined
							}
							placeholder={isPrint ? undefined : props.placeholder}
							className={fitContent ? "max-w-full" : "w-full"}
							style={{
								resize: "none",
								// 1.2 + 2 × 0.15 = hauteur d’un InputTextCv (1.5), interligne serré si le texte passe à la ligne
								padding: singleLine ? "0.15em 0" : "0px",
								fontSize,
								fontWeight,
								lineHeight: 1.2,
								textAlign: textAlign,
								backgroundColor: "transparent",
								border: "none",
								boxShadow: "none",
								color: `var(--${color})`,
								fontFamily: "inherit",
								overflow: "hidden",
								...(singleLine ? { overflowWrap: "anywhere" } : {}),
								...(fitContent === "text" ? { fieldSizing: "content" } : {}),
								...(fitContent === "ch"
									? {
											width: cvInputTextWidth(
												field.value,
												isPrint ? undefined : props.placeholder,
												false,
											),
										}
									: {}),
							}}
							onKeyDown={(e) => {
								if (e.key === "Enter" && (singleLine || (!allowNewline && !e.shiftKey))) {
									if (e.preventDefault) e.preventDefault();
									return false;
								}
							}}
							onFocus={(e) => {
								const y = window.scrollY;
								const x = window.scrollX;
								op.current?.show(e, e.target);
								requestAnimationFrame(() => {
									if (window.scrollY !== y || window.scrollX !== x) {
										window.scrollTo({ top: y, left: x, behavior: "auto" });
									}
								});
								onFocus?.(e);
							}}
							onBlur={(e) => {
								op.current?.hide();
								onBlur?.(e);
							}}
							autoResize
							ref={ref}
						/>
						{fieldState.error && (
							<span className="text-red-500 text-xs -mt-1 mb-1">{fieldState.error.message}</span>
						)}
					</>
				)}
			/>
		</span>
	);
};
