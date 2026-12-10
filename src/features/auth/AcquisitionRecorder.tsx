import { trpc } from "@utils/trpc";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { useEffect, useRef } from "react";
import { acquisitionFromQuery } from "./acquisitionFromUrl";

/**
 * Après une inscription OAuth, le callbackUrl porte la source en `utm_*` : on l'envoie au serveur
 * (qui ne l'enregistre que pour un compte tout juste créé), puis on retire les paramètres de l'URL.
 * Aucun stockage navigateur : rien n'est lu ni écrit en dehors de l'URL courante.
 */
export function AcquisitionRecorder() {
	const router = useRouter();
	const { status } = useSession();
	const record = trpc.user.recordAcquisition.useMutation();
	const sent = useRef(false);

	useEffect(() => {
		if (status !== "authenticated" || !router.isReady || sent.current) return;
		const acquisition = acquisitionFromQuery(router.query);
		if (!acquisition) return;
		sent.current = true;
		record.mutate(acquisition, {
			onSettled: () => {
				const { utm_source, utm_medium, utm_campaign, ...rest } = router.query;
				void router.replace({ pathname: router.pathname, query: rest }, undefined, {
					shallow: true,
				});
			},
		});
	}, [status, router, record]);

	return null;
}
