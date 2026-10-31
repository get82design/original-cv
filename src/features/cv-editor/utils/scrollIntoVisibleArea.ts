/**
 * Défilement vertical minimal (px) pour qu'un élément tienne dans la zone visible
 * [visibleTop, visibleBottom]. 0 s'il y est déjà. Si l'élément est plus haut que la zone,
 * on aligne son haut (le début reste lisible).
 */
export function scrollDeltaToReveal(
	rect: { top: number; bottom: number },
	visibleTop: number,
	visibleBottom: number,
	margin = 8,
): number {
	const top = visibleTop + margin;
	const bottom = visibleBottom - margin;
	if (rect.bottom - rect.top > bottom - top) return rect.top - top;
	if (rect.top < top) return rect.top - top;
	if (rect.bottom > bottom) return rect.bottom - bottom;
	return 0;
}

/** Hauteur approximative de la barre d'application sticky (px). */
const APP_BAR_HEIGHT = 64;

/**
 * Mobile : après un déplacement (flèches), ne scrolle que si l'élément sort de la zone visible
 * entre la barre du haut et le panneau de modification — sinon la page reste où elle est
 * (le header et le reste du CV ne partent pas hors écran).
 */
export function scrollIntoVisibleArea(selector: string) {
	if (typeof window === "undefined") return;
	const el = document.querySelector(selector);
	if (!el) return;
	const panelTop = document.querySelector(".cv-mobile-modif-panel")?.getBoundingClientRect().top;
	const visibleBottom = panelTop ?? window.innerHeight;
	const delta = scrollDeltaToReveal(el.getBoundingClientRect(), APP_BAR_HEIGHT, visibleBottom);
	if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: "smooth" });
}
