import { describe, expect, it } from "vitest";
import {
	DEFAULT_PHOTO_CROP,
	movePhotoCrop,
	normalizePhotoCrop,
	PHOTO_MAX_ZOOM,
	photoCropRect,
	photoGeometry,
	photoStyleClassName,
	resolvePhotoBorder,
	resolvePhotoSrc,
} from "../../../src/components/photo/photoUtils";

describe("photoUtils", () => {
	it("mappe stylePhoto vers des classes border-radius", () => {
		expect(photoStyleClassName("circle")).toBe("rounded-full");
		expect(photoStyleClassName("rounded")).toBe("rounded-2xl");
		expect(photoStyleClassName("flat")).toBe("rounded");
		expect(photoStyleClassName(null)).toBe("rounded");
	});

	it("résout le fallback quand la photo est vide", () => {
		expect(resolvePhotoSrc(null)).toBe("/assets/img/User-avatar.svg.png");
		expect(resolvePhotoSrc("")).toBe("/assets/img/User-avatar.svg.png");
		expect(resolvePhotoSrc("data:image/jpeg;base64,abc")).toBe("data:image/jpeg;base64,abc");
	});
});

describe("photoGeometry", () => {
	it("formes arrondies : boîte = size, classe d'arrondi, pas de découpe", () => {
		expect(photoGeometry("circle", 140)).toEqual({
			boxSize: 140,
			className: "rounded-full",
			innerInset: 0,
		});
		expect(photoGeometry("rounded", 100, 4)).toMatchObject({ boxSize: 100, innerInset: 4 });
		expect(photoGeometry("flat", 100)).not.toHaveProperty("clipPath");
	});

	it("losange : boîte de size × √2 (même surface qu'un carré de size), découpe en polygone", () => {
		const geo = photoGeometry("diamond", 140);
		expect(geo.boxSize).toBe(Math.round(140 * Math.SQRT2));
		expect(geo.boxSize).toBe(198);
		expect(geo.className).toBe("");
		expect(geo.clipPath).toBe("polygon(50% 0, 100% 50%, 50% 100%, 0 50%)");
		expect(geo.innerInset).toBe(0);
	});

	it("losange avec bordure : retrait de l'image = bordure × √2 (épaisseur régulière en oblique)", () => {
		expect(photoGeometry("diamond", 140, 4).innerInset).toBeCloseTo(5.66, 2);
		expect(photoGeometry("diamond", 140, 1).innerInset).toBeCloseTo(1.41, 2);
	});

	it("surface visible du losange ≈ celle d'un carré de côté size", () => {
		const { boxSize } = photoGeometry("diamond", 140);
		expect((boxSize * boxSize) / 2).toBeCloseTo(140 * 140, -2);
	});
});

describe("resolvePhotoBorder", () => {
	it("sans bordure : null", () => {
		expect(resolvePhotoBorder(undefined, "yellow-600")).toBeNull();
		expect(resolvePhotoBorder(null, "yellow-600")).toBeNull();
		expect(resolvePhotoBorder({ width: 0 }, "yellow-600")).toBeNull();
	});

	it("couleur principale du CV et épaisseur 3 px par défaut", () => {
		expect(resolvePhotoBorder({}, "yellow-600")).toEqual({
			color: "var(--yellow-600)",
			width: 3,
		});
	});

	it("couleur en token avec nuance, épaisseur donnée", () => {
		expect(resolvePhotoBorder({ color: "gray", shade: "-300", width: 5 }, "yellow-600")).toEqual({
			color: "var(--gray-300)",
			width: 5,
		});
		expect(resolvePhotoBorder({ color: "white", width: 2 }, null)).toEqual({
			color: "var(--white)",
			width: 2,
		});
	});
});

describe("photo en bulle", () => {
	it("cercle au coin bas-gauche cassé (classes d'arrondi, pas de découpe)", () => {
		expect(photoStyleClassName("bubble")).toBe("rounded-full rounded-bl-none");
		expect(photoGeometry("bubble", 140)).toEqual({
			boxSize: 140,
			className: "rounded-full rounded-bl-none",
			innerInset: 0,
		});
	});

	it("avec bordure : retrait de l'image = épaisseur de la bordure", () => {
		expect(photoGeometry("bubble", 140, 4).innerInset).toBe(4);
	});
});

describe("cadrage de la photo", () => {
	it("zoom 1 centré : plus grand carré possible, centré (paysage et portrait)", () => {
		expect(photoCropRect(400, 200, DEFAULT_PHOTO_CROP)).toEqual({ x: 100, y: 0, side: 200 });
		expect(photoCropRect(200, 400, DEFAULT_PHOTO_CROP)).toEqual({ x: 0, y: 100, side: 200 });
	});

	it("zoom 2 : le carré visible est deux fois plus petit", () => {
		expect(photoCropRect(400, 200, { cx: 0.5, cy: 0.5, zoom: 2 })).toEqual({
			x: 150,
			y: 50,
			side: 100,
		});
	});

	it("le carré ne sort jamais de l'image, centre hors bornes compris", () => {
		expect(photoCropRect(400, 200, { cx: 0, cy: 0, zoom: 2 })).toEqual({ x: 0, y: 0, side: 100 });
		expect(photoCropRect(400, 200, { cx: 1, cy: 1, zoom: 2 })).toEqual({
			x: 300,
			y: 100,
			side: 100,
		});
	});

	it("zoom borné entre 1 et le maximum", () => {
		expect(photoCropRect(200, 200, { cx: 0.5, cy: 0.5, zoom: 0.2 }).side).toBe(200);
		expect(photoCropRect(200, 200, { cx: 0.5, cy: 0.5, zoom: 99 }).side).toBe(200 / PHOTO_MAX_ZOOM);
	});

	it("normalise le centre dans les bornes", () => {
		expect(normalizePhotoCrop(400, 200, { cx: 0, cy: 0.5, zoom: 2 })).toEqual({
			cx: 0.125,
			cy: 0.5,
			zoom: 2,
		});
	});

	it("déplacement : l'image suit le doigt (le carré va en sens inverse) et reste borné", () => {
		const crop = { cx: 0.5, cy: 0.5, zoom: 2 };
		expect(movePhotoCrop(400, 200, crop, 20, 0).cx).toBeCloseTo((200 - 20) / 400);
		expect(movePhotoCrop(400, 200, crop, 9999, 9999)).toEqual({ cx: 0.125, cy: 0.25, zoom: 2 });
		expect(movePhotoCrop(400, 200, crop, -9999, -9999)).toEqual({ cx: 0.875, cy: 0.75, zoom: 2 });
	});

	it("zoom 1 sur image carrée : aucun déplacement possible", () => {
		expect(movePhotoCrop(200, 200, DEFAULT_PHOTO_CROP, 50, 50)).toEqual(DEFAULT_PHOTO_CROP);
	});
});
