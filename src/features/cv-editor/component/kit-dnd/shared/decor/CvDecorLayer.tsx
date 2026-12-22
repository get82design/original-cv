import type { CSSProperties } from "react";
import {
	cornerTrianglePoints,
	decorColorVar,
	decorSizeCss,
	decorSizePx,
	shapeFlip,
	shapeSlotColor,
} from "@/features/cv-editor/utils/cvDecor";
import type { DecorItem } from "@/services/schemas/cvTemplate.schema";
import { SidebarFooterShape } from "../SidebarFooterShape";
import { SVG_SHAPE_CATALOG } from "./svgShapeCatalog";

interface CvDecorLayerProps {
	/** Décors déjà filtrés pour cette page et cette zone. */
	decor: readonly DecorItem[];
	/** Couleur du CV (ex. `teal-600`), pour les décors en `primaryColor`. */
	primaryColor: string | null | undefined;
	/** Fond de la colonne (valeur CSS), pour creuser le pied de sidebar. */
	columnBg?: string | undefined;
	/** Couche devant le contenu (bandeau de pied) au lieu de derrière. */
	front?: boolean;
	/** Position de la couche (sinon toute la zone) : ex. autour du contenu pour `fitContent`. */
	style?: CSSProperties;
}

const CornerTriangle = ({
	item,
	primaryColor,
}: {
	item: DecorItem;
	primaryColor: string | null | undefined;
}) => {
	// viewBox en 100 x 100 étiré à la taille CSS : la taille peut dépendre de la marge de page (calc)
	const size = decorSizeCss(item);
	const points = cornerTrianglePoints(item.anchor, 100);
	if (!points) return null;

	const position: CSSProperties = {
		[item.anchor.startsWith("top") ? "top" : "bottom"]: 0,
		[item.anchor.endsWith("left") ? "left" : "right"]: 0,
	};

	return (
		<svg
			className="absolute"
			style={{ ...position, opacity: item.opacity, width: size, height: size }}
			viewBox="0 0 100 100"
			preserveAspectRatio="none"
			aria-hidden="true"
		>
			{/* fill en style inline : `var()` dans un attribut SVG n'est pas fiable partout. */}
			<polygon points={points} style={{ fill: decorColorVar(item, primaryColor) }} />
		</svg>
	);
};

/** Trait vertical sur le bord gauche ou droit de la zone, sur toute sa hauteur. */
const ColumnRule = ({
	item,
	primaryColor,
}: {
	item: DecorItem;
	primaryColor: string | null | undefined;
}) => {
	if (item.anchor !== "left" && item.anchor !== "right") return null;
	return (
		<div
			className="absolute top-0 bottom-0"
			style={{
				[item.anchor]: 0,
				width: decorSizePx(item),
				background: decorColorVar(item, primaryColor),
				// `offset` : la couche n'est plus rognée, le trait peut déborder dans l'écart entre colonnes
				...(item.offset ? { transform: `translateX(${item.offset}px)` } : {}),
				opacity: item.opacity,
			}}
		/>
	);
};

/**
 * Forme SVG du catalogue, ancrée dans un coin. La forme est dessinée pour son coin « natif » : les
 * autres coins s'obtiennent par symétrie. `size` = largeur en px (sinon celle de la forme), la hauteur
 * suit le rapport du dessin. Chaque emplacement de couleur dérive de la couleur du décor.
 */
const SvgShape = ({
	item,
	primaryColor,
}: {
	item: DecorItem;
	primaryColor: string | null | undefined;
}) => {
	const def = item.shape ? SVG_SHAPE_CATALOG[item.shape] : undefined;
	if (!def) return null;
	const flip = shapeFlip(def.native, item.anchor);
	if (!flip) return null;

	const width = item.size ?? def.defaultWidth;
	const height = Math.round((width * def.viewBox.height) / def.viewBox.width);
	const base = decorColorVar(item, primaryColor);
	const transform = [
		item.offset ? `translateX(${item.offset}px)` : null,
		item.offsetY ? `translateY(${item.offsetY}px)` : null,
		flip.flipX || flip.flipY ? `scale(${flip.flipX ? -1 : 1}, ${flip.flipY ? -1 : 1})` : null,
	]
		.filter(Boolean)
		.join(" ");

	const position: CSSProperties = {
		[item.anchor.startsWith("top") ? "top" : "bottom"]: 0,
		[item.anchor.endsWith("left") ? "left" : "right"]: 0,
	};

	return (
		<svg
			className="absolute"
			style={{
				...position,
				width,
				height,
				opacity: item.opacity,
				...(transform ? { transform } : {}),
			}}
			viewBox={`0 0 ${def.viewBox.width} ${def.viewBox.height}`}
			aria-hidden="true"
		>
			{/* fill en style inline : `var()` / `color-mix()` dans un attribut SVG n'est pas fiable partout. */}
			{def.paths.map((path) => (
				<path
					key={`${path.slot}-${path.d}`}
					d={path.d}
					style={{ fill: shapeSlotColor(path.slot, base) }}
				/>
			))}
		</svg>
	);
};
/**
 * Forme étirable (`fitContent`) : remplit toute sa couche (largeur de la colonne, hauteur du contenu).
 * Découpée en trois tranches du même dessin : les chapeaux haut et bas gardent leurs proportions,
 * seule la bande `stretchY` (un rectangle) s'étire, sans déformer les arrondis.
 */
const FittedSvgShape = ({
	item,
	primaryColor,
}: {
	item: DecorItem;
	primaryColor: string | null | undefined;
}) => {
	const def = item.shape ? SVG_SHAPE_CATALOG[item.shape] : undefined;
	const stretch = def?.stretchY;
	if (!def || !stretch) return null;
	const flip = shapeFlip(def.native, item.anchor);
	if (!flip) return null;

	const { width: w, height: h } = def.viewBox;
	const base = decorColorVar(item, primaryColor);
	const paths = def.paths.map((path) => (
		<path
			key={`${path.slot}-${path.d}`}
			d={path.d}
			style={{ fill: shapeSlotColor(path.slot, base) }}
		/>
	));
	// chaque chapeau garde le rapport de sa tranche : sa hauteur suit la largeur de la colonne
	const cap = (y: number, height: number) => (
		<svg
			className="block w-full shrink-0"
			style={{ aspectRatio: `${w} / ${height}` }}
			viewBox={`0 ${y} ${w} ${height}`}
			preserveAspectRatio="none"
			aria-hidden="true"
		>
			{paths}
		</svg>
	);

	return (
		<div
			className="absolute inset-0 flex flex-col"
			style={{
				opacity: item.opacity,
				...(flip.flipX || flip.flipY
					? { transform: `scale(${flip.flipX ? -1 : 1}, ${flip.flipY ? -1 : 1})` }
					: {}),
			}}
		>
			{cap(0, stretch.from)}
			<svg
				className="block min-h-0 w-full flex-1"
				viewBox={`0 ${stretch.from} ${w} ${stretch.to - stretch.from}`}
				preserveAspectRatio="none"
				aria-hidden="true"
			>
				{paths}
			</svg>
			{cap(stretch.to, h - stretch.to)}
		</div>
	);
};

/** Bandeau de couleur sur toute la largeur de la zone, collé en bas. */
const FooterBand = ({
	item,
	primaryColor,
}: {
	item: DecorItem;
	primaryColor: string | null | undefined;
}) => (
	<div
		className="absolute inset-x-0 bottom-0"
		style={{
			height: decorSizePx(item),
			background: decorColorVar(item, primaryColor),
			opacity: item.opacity,
		}}
	/>
);

/**
 * Couche de décors d'une page ou d'une colonne : posée en premier enfant du conteneur, derrière son
 * contenu mais devant son fond. Le conteneur doit être `relative` et créer son contexte d'empilement
 * (`isolate`) : le `z-index` négatif place la couche sous le contenu sans passer derrière le fond.
 * Avec `front`, la couche passe au contraire devant le contenu et les fonds de colonne (bandeau de
 * pied), sous la signature.
 */
export const CvDecorLayer = ({
	decor,
	primaryColor,
	columnBg,
	front = false,
	style,
}: CvDecorLayerProps) => {
	if (decor.length === 0) return null;

	return (
		<div
			aria-hidden="true"
			data-cv-decor={front ? "front" : "back"}
			className="pointer-events-none absolute inset-0"
			style={{ zIndex: front ? 1 : -1, ...style }}
		>
			{decor.map((item, index) => {
				const key = `${item.kind}-${item.zone}-${item.anchor}-${index}`;
				if (item.kind === "cornerTriangle") {
					return <CornerTriangle key={key} item={item} primaryColor={primaryColor} />;
				}
				if (item.kind === "columnRule") {
					return <ColumnRule key={key} item={item} primaryColor={primaryColor} />;
				}
				if (item.kind === "svgShape") {
					return item.fitContent ? (
						<FittedSvgShape key={key} item={item} primaryColor={primaryColor} />
					) : (
						<SvgShape key={key} item={item} primaryColor={primaryColor} />
					);
				}
				if (item.kind === "footerBand") {
					return <FooterBand key={key} item={item} primaryColor={primaryColor} />;
				}
				return (
					<SidebarFooterShape
						key={key}
						color={decorColorVar(item, primaryColor)}
						columnBg={columnBg ?? "#fff"}
					/>
				);
			})}
		</div>
	);
};
