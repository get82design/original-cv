import {
	type JSX,
	type ReactNode,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useFormContext } from "react-hook-form";
import { FieldNameHeader } from "@/features/cv-editor/utils/fields/fieldNameHeader";
import { GetPrimaryColor } from "@/features/cv-editor/utils/utilsCv/color";
import { useChangeTextFormat } from "@/features/cv-editor/utils/utilsCv/font";
import { ChangeSpaceDocumentApercu } from "@/features/cv-editor/utils/utilsCv/marge";
import type {
	BaseTextSettings,
	TemplateLayout,
} from "@/services/schemas/cvTemplate.schema";
import { HeaderSubTitleFont, HeaderTitleFont } from "../utils/roleFont";

interface HeaderSplitThreeSidebarContainerProps {
	modelGeneral: TemplateLayout;
	photo: JSX.Element;
	emailCompo: JSX.Element;
	phoneCompo: JSX.Element;
	locationCompo: JSX.Element;
	drivingLicenseCompo: JSX.Element;
}

/** Teinte claire de la couleur principale (formes décoratives, pastille). */
const softPrimary = (primaryColor: string, percent: number) =>
	`color-mix(in srgb, var(--${primaryColor}) ${percent}%, white)`;

/** Slot sidebar de HeaderSplitThree : photo sur formes organiques + coordonnées. */
export const HeaderSplitThreeSidebarContainer = ({
	modelGeneral,
	photo,
	emailCompo,
	phoneCompo,
	locationCompo,
	drivingLicenseCompo,
}: HeaderSplitThreeSidebarContainerProps) => {
	const primaryColor = GetPrimaryColor();

	return (
		<div
			className={`w-full flex flex-col items-center gap-4 pb-4 ${ChangeSpaceDocumentApercu(
				modelGeneral?.space,
			)}`}
		>
			{modelGeneral?.withPhoto && (
				<div className="relative flex items-center justify-center p-4">
					{/* Formes décoratives derrière la photo (sans effet sur la mise en page) */}
					{/* cercle principal centré, plus grand que la photo et calé en haut : il dépasse au-dessus */}
					<span
						aria-hidden
						className="absolute"
						style={{
							width: "72%",
							aspectRatio: "1",
							borderRadius: "50%",
							top: 0,
							left: "50%",
							transform: "translateX(-50%)",
							backgroundColor: softPrimary(primaryColor, 45),
						}}
					/>
					{/* cercle à droite, centré verticalement */}
					<span
						aria-hidden
						className="absolute"
						style={{
							width: "30%",
							aspectRatio: "1",
							borderRadius: "50%",
							top: "50%",
							right: 0,
							transform: "translateY(-50%)",
							backgroundColor: softPrimary(primaryColor, 60),
						}}
					/>
					<span
						aria-hidden
						className="absolute"
						style={{
							width: "92%",
							height: "92%",
							bottom: 0,
							left: 0,
							borderRadius: "58% 42% 55% 45% / 48% 55% 45% 52%",
							backgroundColor: softPrimary(primaryColor, 30),
						}}
					/>
					<span
						aria-hidden
						className="absolute"
						style={{
							// au-dessus de la photo
							zIndex: 2,
							width: 22,
							height: 22,
							borderRadius: "50%",
							bottom: "22%",
							left: "12%",
							backgroundColor: `var(--${primaryColor})`,
						}}
					/>
					<div className="relative">{photo}</div>
				</div>
			)}
			{/* Contacts empilés : le libellé email peut être long, une rangée déborderait */}
			<div className="w-full flex flex-col gap-0.5">
				{emailCompo}
				{phoneCompo}
				{locationCompo}
				{drivingLicenseCompo}
			</div>
		</div>
	);
};

interface HeaderSplitThreeMainContainerProps {
	modelGeneral: TemplateLayout;
	titleCompo: JSX.Element;
	subTitleCompo: JSX.Element;
	/** Placement de la pastille dans la colonne (suit l’alignement du sous-titre). */
	subTitleAlign?: "left" | "center" | "right" | "justify";
	placeholderSubTitle?: string;
}

/** Marges internes de la pastille : identiques à gauche/droite et dessus/dessous. */
const PILL_PAD_Y = "0.4rem";
const PILL_PAD_X = "1.25rem";

/** Largeur en plus donnée au champ réel (débord invisible dans la marge droite). */
const FIELD_SLACK_PX = 12;

const JUSTIFY = {
	left: "justify-start",
	center: "justify-center",
	right: "justify-end",
} as const;

interface SubTitlePillProps {
	text: string;
	fontSize: string;
	fontWeight: number;
	align: "left" | "center" | "right";
	background: string;
	children: ReactNode;
}

/**
 * Pastille ajustée à la ligne la plus large du texte (un `fit-content` ne se resserre pas
 * autour d’un texte multiligne). Un miroir invisible, à la largeur max disponible, est mesuré
 * ligne par ligne ; la pastille prend cette largeur + marges égales gauche/droite, et le
 * champ réel est superposé dans ces marges.
 */
const SubTitlePill = ({
	text,
	fontSize,
	fontWeight,
	align,
	background,
	children,
}: SubTitlePillProps) => {
	const wrapperRef = useRef<HTMLDivElement>(null);
	const measureRef = useRef<HTMLSpanElement>(null);
	const [lineWidth, setLineWidth] = useState<number | null>(null);

	// biome-ignore lint/correctness/useExhaustiveDependencies: text/fontSize/fontWeight changent la mesure
	useLayoutEffect(() => {
		const wrapper = wrapperRef.current;
		const measure = measureRef.current;
		if (!wrapper || !measure) return;

		const compute = () => {
			const node = measure.firstChild;
			if (!node) return;
			const range = document.createRange();
			range.selectNodeContents(node);
			const rects = Array.from(range.getClientRects()).filter(
				(r) => r.width > 0,
			);
			if (rects.length === 0) return;
			// l’aperçu peut être mis à l’échelle (transform) : on revient en px non transformés
			const scale =
				measure.getBoundingClientRect().width / measure.offsetWidth || 1;
			const left = Math.min(...rects.map((r) => r.left));
			const right = Math.max(...rects.map((r) => r.right));
			// +2px : marge anti-arrondi pour que le champ réel ne passe pas à la ligne
			setLineWidth(Math.ceil((right - left) / scale) + 2);
		};

		compute();
		const ro = new ResizeObserver(compute);
		ro.observe(wrapper);
		document.fonts?.ready.then(compute);
		return () => ro.disconnect();
	}, [text, fontSize, fontWeight]);

	const textStyle = {
		fontSize,
		fontWeight,
		lineHeight: 1.2,
		whiteSpace: "pre-wrap",
		overflowWrap: "anywhere",
		textTransform: "uppercase",
		letterSpacing: "0.1em",
	} as const;

	return (
		<div ref={wrapperRef} className={`relative w-full flex ${JUSTIFY[align]}`}>
			<span
				ref={measureRef}
				aria-hidden
				className="absolute block pointer-events-none"
				style={{
					...textStyle,
					top: 0,
					left: 0,
					visibility: "hidden",
					width: `calc(100% - 2 * ${PILL_PAD_X})`,
				}}
			>
				{text}
			</span>
			<div
				className="relative [&_textarea]:uppercase [&_textarea]:tracking-[0.1em]"
				style={{
					width: lineWidth
						? `calc(${lineWidth}px + 2 * ${PILL_PAD_X})`
						: undefined,
					maxWidth: "100%",
					borderRadius: "9999px",
					backgroundColor: background,
				}}
			>
				<span
					aria-hidden
					className="block"
					style={{
						...textStyle,
						visibility: "hidden",
						padding: `${PILL_PAD_Y} ${PILL_PAD_X}`,
					}}
				>
					{`${text} `}
				</span>
				{/* textarea en bloc et à 100 % de la zone texte : pas d’espace de ligne, pas de hauteur JS qui déborde */}
				<div
					className="absolute [&>span]:block [&>span]:h-full [&_textarea]:block [&_textarea]:!h-full"
					style={{
						top: PILL_PAD_Y,
						bottom: PILL_PAD_Y,
						left: PILL_PAD_X,
						// le champ déborde un peu dans la marge droite : même si son texte est un poil
						// plus large que le miroir, il ne passe jamais à la ligne (ligne masquée)
						right: `calc(${PILL_PAD_X} - ${FIELD_SLACK_PX}px)`,
					}}
				>
					{children}
				</div>
			</div>
		</div>
	);
};

/** Slot colonne principale de HeaderSplitThree : grand nom puis intitulé en pastille. */
export const HeaderSplitThreeMainContainer = ({
	modelGeneral,
	titleCompo,
	subTitleCompo,
	subTitleAlign = "left",
	placeholderSubTitle = "",
}: HeaderSplitThreeMainContainerProps) => {
	const primaryColor = GetPrimaryColor();
	const { watch } = useFormContext();
	const subTitleSettings: BaseTextSettings = watch(
		FieldNameHeader.settingsSubTitle,
	);
	const subTitleValue: string =
		watch(FieldNameHeader.subTitle) || placeholderSubTitle;
	const { getSize, getWeight } = useChangeTextFormat({
		model: subTitleSettings,
		changeSize: "2px",
	});

	return (
		<div
			className={`w-full flex flex-col gap-0 pb-4 ${ChangeSpaceDocumentApercu(modelGeneral?.space)}`}
		>
			<HeaderTitleFont>
				<div className="w-full" style={{ textTransform: "uppercase" }}>
					{titleCompo}
				</div>
			</HeaderTitleFont>
			<HeaderSubTitleFont>
				<SubTitlePill
					text={subTitleValue}
					fontSize={getSize()}
					fontWeight={getWeight()}
					align={
						subTitleAlign === "right" || subTitleAlign === "center"
							? subTitleAlign
							: "left"
					}
					background={softPrimary(primaryColor, 45)}
				>
					{subTitleCompo}
				</SubTitlePill>
			</HeaderSubTitleFont>
		</div>
	);
};
