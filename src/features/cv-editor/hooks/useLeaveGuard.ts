import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";

interface LeaveGuardOptions {
	/** true : la sortie est suspendue et `pendingUrl` est renseigné. */
	shouldBlock: () => boolean;
	/** Appelé quand la page est vraiment quittée (lien interne, retour, rechargement, fermeture). */
	onLeave: () => void;
}

/**
 * Surveille toutes les sorties de l’éditeur. Les liens internes et le bouton retour passent par
 * notre fenêtre de confirmation ; recharger ou fermer l’onglet, par celle du navigateur.
 */
export function useLeaveGuard({ shouldBlock, onLeave }: LeaveGuardOptions) {
	const router = useRouter();
	const [pendingUrl, setPendingUrl] = useState<string | null>(null);
	const allowNext = useRef(false);
	const optionsRef = useRef({ shouldBlock, onLeave });
	optionsRef.current = { shouldBlock, onLeave };

	// biome-ignore lint/correctness/useExhaustiveDependencies: écouteurs posés une fois, l’adresse est suivie par routeChangeComplete
	useEffect(() => {
		// Entrée d’historique de l’éditeur, à remettre si on annule un retour arrière.
		let editorState: unknown = window.history.state;
		let editorUrl = router.asPath;

		const onRouteStart = (url: string, { shallow }: { shallow: boolean }) => {
			if (shallow) return;
			if (!allowNext.current && optionsRef.current.shouldBlock()) {
				setPendingUrl(url);
				// Seul moyen d’annuler une navigation du Pages Router (une chaîne, pas une Error :
				// l’annulation est voulue, elle ne doit pas remonter comme un plantage).
				throw "Navigation suspendue : modifications non enregistrées";
			}
			optionsRef.current.onLeave();
		};
		const onRouteComplete = (url: string) => {
			allowNext.current = false;
			editorState = window.history.state;
			editorUrl = url;
		};
		const onBeforeUnload = (e: BeforeUnloadEvent) => {
			if (optionsRef.current.shouldBlock()) e.preventDefault();
			else optionsRef.current.onLeave();
		};
		// Safari mobile n’émet pas toujours beforeunload.
		const onPageHide = () => optionsRef.current.onLeave();

		router.beforePopState(({ as }) => {
			if (allowNext.current || !optionsRef.current.shouldBlock()) return true;
			// Le navigateur a déjà changé l’adresse : on la rétablit.
			window.history.pushState(editorState, "", editorUrl);
			setPendingUrl(as);
			return false;
		});
		router.events.on("routeChangeStart", onRouteStart);
		router.events.on("routeChangeComplete", onRouteComplete);
		window.addEventListener("beforeunload", onBeforeUnload);
		window.addEventListener("pagehide", onPageHide);
		return () => {
			router.beforePopState(() => true);
			router.events.off("routeChangeStart", onRouteStart);
			router.events.off("routeChangeComplete", onRouteComplete);
			window.removeEventListener("beforeunload", onBeforeUnload);
			window.removeEventListener("pagehide", onPageHide);
		};
	}, []);

	const stay = useCallback(() => setPendingUrl(null), []);

	const leave = useCallback(async () => {
		if (!pendingUrl) return;
		allowNext.current = true;
		setPendingUrl(null);
		await router.push(pendingUrl);
	}, [pendingUrl, router]);

	return { pendingUrl, stay, leave };
}
