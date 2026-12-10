/**
 * Source d'acquisition lue dans l'URL (UTM) ou dans le referrer, sans aucun stockage navigateur :
 * elle n'est captée que sur la page d'inscription / connexion elle-même, et transmise au serveur
 * (champ `acquisition` de `register`, ou paramètres `utm_*` du callbackUrl OAuth).
 */

export type ClientAcquisition = {
	source: string;
	medium?: string;
	campaign?: string;
};

type QueryLike = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
	const v = Array.isArray(value) ? value[0] : value;
	return v?.trim() ? v : undefined;
}

/** Domaine d'un referrer externe ; `undefined` si vide, invalide ou interne au site. */
function externalReferrerHost(referrer: string, ownHost: string): string | undefined {
	if (!referrer) return undefined;
	try {
		const host = new URL(referrer).hostname.replace(/^www\./, "");
		const own = ownHost.replace(/:\d+$/, "").replace(/^www\./, "");
		return host && host !== own ? host : undefined;
	} catch {
		return undefined;
	}
}

/** UTM seuls (sans referrer) : utilisé après un retour OAuth, où le referrer est celui du fournisseur. */
export function acquisitionFromQuery(query: QueryLike): ClientAcquisition | undefined {
	const source = first(query.utm_source);
	if (!source) return undefined;
	const medium = first(query.utm_medium);
	const campaign = first(query.utm_campaign);
	return { source, ...(medium ? { medium } : {}), ...(campaign ? { campaign } : {}) };
}

/** UTM d'abord, sinon domaine du referrer externe (medium « referral »). */
export function readAcquisition(
	query: QueryLike,
	referrer: string,
	ownHost: string,
): ClientAcquisition | undefined {
	const fromQuery = acquisitionFromQuery(query);
	if (fromQuery) return fromQuery;
	const host = externalReferrerHost(referrer, ownHost);
	return host ? { source: host, medium: "referral" } : undefined;
}

/** Ajoute la source en paramètres `utm_*` d'un chemin interne (callbackUrl OAuth). */
export function withAcquisition(path: string, acquisition: ClientAcquisition | undefined): string {
	if (!acquisition) return path;
	const params = new URLSearchParams({ utm_source: acquisition.source });
	if (acquisition.medium) params.set("utm_medium", acquisition.medium);
	if (acquisition.campaign) params.set("utm_campaign", acquisition.campaign);
	return `${path}${path.includes("?") ? "&" : "?"}${params.toString()}`;
}
