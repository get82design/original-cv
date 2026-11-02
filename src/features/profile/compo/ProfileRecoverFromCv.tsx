import { trpc } from "@utils/trpc";
import { useRouter } from "next/router";
import { Toast } from "primereact/toast";
import { useEffect, useRef } from "react";
import { useFormContext } from "react-hook-form";
import type { ProfileSaveInput } from "@/services/schemas/profileSave.schema";
import { mapCvToProfileFormValues } from "../mapCvToProfileFormValues";
import { PROFILE_INFORMATIONS_PATH, parseRecoverCvId } from "../profileRoutes";

/**
 * À placer dans `FormProfile` : si l'URL porte `?recoverCv=<id>`, remplit le formulaire avec ce CV
 * (sans enregistrer), puis retire le paramètre pour qu'un rechargement ne le rejoue pas.
 */
export const ProfileRecoverFromCv = () => {
	const router = useRouter();
	const utils = trpc.useUtils();
	const toast = useRef<Toast>(null);
	const handledCvId = useRef<string | null>(null);
	const { getValues, reset } = useFormContext<ProfileSaveInput & { id?: string }>();
	// Attendre le profil : `FormProfile` le charge dans le formulaire au même moment.
	const { isFetched } = trpc.profile.completeMe.useQuery();
	const cvId = parseRecoverCvId(router.query.recoverCv);

	// biome-ignore lint/correctness/useExhaustiveDependencies: une seule récupération par CV demandé
	useEffect(() => {
		if (!router.isReady || !cvId || !isFetched || handledCvId.current === cvId) return;
		handledCvId.current = cvId;

		void (async () => {
			try {
				const cv = await utils.cv.byId.fetch({ id: cvId });
				if (!cv) {
					throw new Error("CV introuvable");
				}
				const current = getValues();
				const mapped = mapCvToProfileFormValues(cv);
				reset(
					{
						...mapped,
						...(current.id != null ? { id: current.id } : {}),
						...(mapped.description != null
							? {
									description: {
										description: mapped.description.description,
										...(current.description?.id != null ? { id: current.description.id } : {}),
									},
								}
							: { description: null }),
						...(mapped.philosophy != null
							? {
									philosophy: {
										citation: mapped.philosophy.citation,
										author: mapped.philosophy.author ?? null,
										...(current.philosophy?.id != null ? { id: current.philosophy.id } : {}),
									},
								}
							: { philosophy: null }),
					},
					{ keepDefaultValues: false },
				);
				toast.current?.show({
					severity: "success",
					summary: "Données récupérées",
					detail: "Le formulaire profil a été rempli avec ce CV. Pensez à enregistrer.",
					life: 4500,
				});
			} catch (err) {
				toast.current?.show({
					severity: "error",
					summary: "Récupération impossible",
					detail: err instanceof Error ? err.message : "Une erreur est survenue.",
					life: 5000,
				});
			} finally {
				void router.replace(PROFILE_INFORMATIONS_PATH, undefined, { shallow: true });
			}
		})();
	}, [router.isReady, cvId, isFetched]);

	return <Toast ref={toast} position="top-center" />;
};
