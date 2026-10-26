import { decorColorVar } from "@/features/cv-editor/utils/cvDecor";
import type { DecorItem, StylePhoto } from "@/services/schemas/cvTemplate.schema";

const FALLBACK_PHOTO = "/assets/img/User-avatar.svg.png";

export function photoStyleClassName(stylePhoto: StylePhoto | null | undefined): string {
	if (stylePhoto === "circle") return "rounded-full";
	if (stylePhoto === "rounded") return "rounded-2xl";
	// bulle : cercle dont le coin bas-gauche est cassé (resté carré)
	if (stylePhoto === "bubble") return "rounded-full rounded-bl-none";
	return "rounded";
}

const DIAMOND_CLIP_PATH = "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)";

export type PhotoGeometry = {
	/** Côté (px) de la boîte carrée réellement dessinée. */
	boxSize: number;
	/** Classe d'arrondi (vide pour le losange, qui est découpé par `clipPath`). */
	className: string;
	clipPath?: string;
	/** Retrait (px) de l'image à l'intérieur de la bordure, mesuré le long des côtés de la boîte. */
	innerInset: number;
};

/**
 * Géométrie d'une photo. `size` est le côté du carré de même surface : un losange occupe la moitié
 * de sa boîte, donc sa boîte vaut `size × √2` (même surface visible qu'un carré de `size`). Pour
 * garder une bordure d'épaisseur régulière sur les côtés obliques du losange, le retrait de l'image
 * vaut `bordure × √2`.
 */
export function photoGeometry(
	stylePhoto: StylePhoto | null | undefined,
	size: number,
	borderWidth = 0,
): PhotoGeometry {
	if (stylePhoto === "diamond") {
		return {
			boxSize: Math.round(size * Math.SQRT2),
			className: "",
			clipPath: DIAMOND_CLIP_PATH,
			innerInset: Math.round(borderWidth * Math.SQRT2 * 100) / 100,
		};
	}
	return { boxSize: size, className: photoStyleClassName(stylePhoto), innerInset: borderWidth };
}

export type PhotoBorderLayout = {
	color?: "primaryColor" | "gray" | "black" | "white" | undefined;
	shade?: string | undefined;
	width?: number | undefined;
};

/** Bordure prête à l'emploi (couleur CSS + épaisseur), ou `null` sans bordure. */
export function resolvePhotoBorder(
	border: PhotoBorderLayout | null | undefined,
	primaryColor: string | null | undefined,
): { color: string; width: number } | null {
	if (!border) return null;
	const width = border.width ?? 3;
	if (width <= 0) return null;
	return {
		color: decorColorVar(
			{ color: border.color ?? "primaryColor", shade: border.shade as DecorItem["shade"] },
			primaryColor,
		),
		width,
	};
}

export function resolvePhotoSrc(photo: string | null | undefined): string {
	if (photo && photo.trim() !== "") return photo;
	return FALLBACK_PHOTO;
}

/** Cadrage carré : centre normalisé (0..1 de l'image) et zoom (≥ 1, 1 = plus grand carré possible). */
export type PhotoCrop = { cx: number; cy: number; zoom: number };

export const PHOTO_MAX_ZOOM = 4;
export const DEFAULT_PHOTO_CROP: PhotoCrop = { cx: 0.5, cy: 0.5, zoom: 1 };

export type PhotoCropRect = { x: number; y: number; side: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Carré source (px) visible pour ce cadrage ; il reste toujours dans l'image. */
export function photoCropRect(imgWidth: number, imgHeight: number, crop: PhotoCrop): PhotoCropRect {
	const zoom = clamp(crop.zoom, 1, PHOTO_MAX_ZOOM);
	const side = Math.min(imgWidth, imgHeight) / zoom;
	return {
		side,
		x: clamp(crop.cx * imgWidth - side / 2, 0, imgWidth - side),
		y: clamp(crop.cy * imgHeight - side / 2, 0, imgHeight - side),
	};
}

/** Cadrage normalisé (centre et zoom recalés dans les bornes de l'image). */
export function normalizePhotoCrop(
	imgWidth: number,
	imgHeight: number,
	crop: PhotoCrop,
): PhotoCrop {
	const rect = photoCropRect(imgWidth, imgHeight, crop);
	return {
		zoom: clamp(crop.zoom, 1, PHOTO_MAX_ZOOM),
		cx: (rect.x + rect.side / 2) / imgWidth,
		cy: (rect.y + rect.side / 2) / imgHeight,
	};
}

/** Déplace le cadrage de (dx, dy) pixels source (l'image suit le doigt : le carré va dans l'autre sens). */
export function movePhotoCrop(
	imgWidth: number,
	imgHeight: number,
	crop: PhotoCrop,
	dx: number,
	dy: number,
): PhotoCrop {
	return normalizePhotoCrop(imgWidth, imgHeight, {
		...crop,
		cx: crop.cx - dx / imgWidth,
		cy: crop.cy - dy / imgHeight,
	});
}

function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onerror = () => reject(new Error("Image illisible."));
		img.onload = () => resolve(img);
		img.src = src;
	});
}

/** Dimensions naturelles d'une image (data URL ou URL). */
export async function readImageSize(src: string): Promise<{ width: number; height: number }> {
	const img = await loadImage(src);
	return { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
}

/** Recadre l'image en carré selon `crop` et renvoie une data URL JPEG (côté ≤ `maxSide`). */
export async function cropPhotoDataUrl(
	src: string,
	crop: PhotoCrop,
	options?: { maxSide?: number; quality?: number },
): Promise<string> {
	const img = await loadImage(src);
	const width = img.naturalWidth || img.width;
	const height = img.naturalHeight || img.height;
	const rect = photoCropRect(width, height, crop);
	const out = Math.max(1, Math.min(options?.maxSide ?? 512, Math.floor(rect.side)));
	const canvas = document.createElement("canvas");
	canvas.width = out;
	canvas.height = out;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Canvas indisponible.");
	ctx.drawImage(img, rect.x, rect.y, rect.side, rect.side, 0, 0, out, out);
	return canvas.toDataURL("image/jpeg", options?.quality ?? 0.85);
}

/** Lit un fichier image et le compresse en data URL JPEG (max côté ~512px). */
export function fileToPhotoDataUrl(
	file: File,
	options?: { maxSide?: number; quality?: number },
): Promise<string> {
	const maxSide = options?.maxSide ?? 512;
	const quality = options?.quality ?? 0.85;

	return new Promise((resolve, reject) => {
		if (!file.type.startsWith("image/")) {
			reject(new Error("Le fichier doit être une image."));
			return;
		}

		const reader = new FileReader();
		reader.onerror = () => reject(new Error("Lecture de l'image impossible."));
		reader.onload = () => {
			const result = reader.result;
			if (typeof result !== "string") {
				reject(new Error("Format d'image invalide."));
				return;
			}

			const img = new Image();
			img.onerror = () => reject(new Error("Image illisible."));
			img.onload = () => {
				const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
				const width = Math.max(1, Math.round(img.width * scale));
				const height = Math.max(1, Math.round(img.height * scale));
				const canvas = document.createElement("canvas");
				canvas.width = width;
				canvas.height = height;
				const ctx = canvas.getContext("2d");
				if (!ctx) {
					reject(new Error("Canvas indisponible."));
					return;
				}
				ctx.drawImage(img, 0, 0, width, height);
				resolve(canvas.toDataURL("image/jpeg", quality));
			};
			img.src = result;
		};
		reader.readAsDataURL(file);
	});
}
