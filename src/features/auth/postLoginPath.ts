/** Origine fictive : sert seulement à lire un chemin relatif. */
const BASE = "http://interne.invalid";

/**
 * Page à ouvrir après la connexion : celle demandée (`callbackUrl`, posé par le middleware), sinon
 * le brouillon invité, sinon l'accueil. Une adresse externe est ignorée (redirection ouverte).
 */
export function postLoginPath(
	callbackUrl: string | string[] | undefined,
	hasGuestDraft: boolean,
	ownOrigin: string,
): string {
	const fallback = hasGuestDraft ? "/cv/0" : "/";
	const value = Array.isArray(callbackUrl) ? callbackUrl[0] : callbackUrl;
	if (!value) return fallback;
	try {
		const url = new URL(value, BASE);
		if (url.origin !== BASE && url.origin !== ownOrigin) return fallback;
		// « /chemin//site » reste interne, mais « //site » en tête serait lu comme un autre domaine
		if (url.pathname.startsWith("//")) return fallback;
		if (["/", "/login", "/register"].includes(url.pathname)) return fallback;
		return `${url.pathname}${url.search}${url.hash}`;
	} catch {
		return fallback;
	}
}
