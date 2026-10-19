import { trpc } from "@utils/trpc";
import { useSession } from "next-auth/react";
import {
	createContext,
	type PropsWithChildren,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
import {
	type AiResultLike,
	aiResultToAdviceEntry,
} from "@/features/cv-editor/utils/aiResultToAdviceEntry";
import type { CvCoverLetter } from "@/services/schemas/cvCoverLetter.schema";
import type { CvMatchJob } from "@/services/schemas/cvMatchJob.schema";
import type { CvReview } from "@/services/schemas/cvReview.schema";
import type {
	CvRewriteSection,
	CvRewriteSectionType,
} from "@/services/schemas/cvRewriteSection.schema";

/** Kinds de conseils empilables dans l’onglet IA. */
export type AiAdviceKind =
	| "review-cv"
	| "rewrite-section"
	| "cover-letter"
	| "match-job"
	| "match-rome-fiche";

export type AiAdviceEntry = {
	/** Id du résultat conservé en base (comptes connectés). */
	id: string;
	kind: AiAdviceKind;
	/** Libellé affiché (ex. « Relecture générale », « Expérience · Dev ») */
	title: string;
	/** Date de génération (ms) */
	createdAt: number;
	review: CvReview;
	/** Lettre complète — pour rouvrir la modale sans changer le résumé affiché */
	coverLetter?: CvCoverLetter;
	/** Résultat match-job / match-rome-fiche — pour rouvrir la modale dédiée */
	matchJob?: CvMatchJob;
	/** True si le match vient d’une fiche ROME (réouvre DialogFicheMetier). */
	matchRomeFiche?: boolean;
	/** Reformulation générée — pour rouvrir l’aperçu */
	rewrite?: CvRewriteSection;
	rewriteSectionType?: CvRewriteSectionType;
	/** True une fois la reformulation appliquée au CV (aperçu alors en lecture seule). */
	rewriteApplied?: boolean;
};

type AiAdviceContextValue = {
	entries: AiAdviceEntry[];
	/** Ajoute un résultat tout juste généré (déjà conservé côté serveur). */
	pushResult: (result: AiResultLike) => void;
	/** Marque une reformulation comme appliquée (état local + serveur). */
	markRewriteApplied: (id: string) => void;
	removeAdvice: (id: string) => void;
	clearAdvice: () => void;
	/** Incrémenté à chaque nouveau conseil — le dock ouvre l’onglet IA */
	iaTabNonce: number;
};

const AiAdviceContext = createContext<AiAdviceContextValue | null>(null);

export const useAiAdvice = () => {
	const ctx = useContext(AiAdviceContext);
	if (!ctx) {
		throw new Error("useAiAdvice must be used within AiAdviceProvider");
	}
	return ctx;
};

/** Récents d’abord ; les doublons (même id) gardent la version en mémoire. */
function mergeEntries(current: AiAdviceEntry[], incoming: AiAdviceEntry[]): AiAdviceEntry[] {
	const known = new Set(current.map((e) => e.id));
	const added = incoming.filter((e) => !known.has(e.id));
	if (added.length === 0) return current;
	return [...current, ...added].sort((a, b) => b.createdAt - a.createdAt);
}

interface AiAdviceProviderProps extends PropsWithChildren {
	/** CV ouvert dans l’éditeur ; absent ou « 0 » = CV pas encore enregistré. */
	cvId?: string | null | undefined;
}

export const AiAdviceProvider = ({ children, cvId }: AiAdviceProviderProps) => {
	const { status } = useSession();
	const persistedCvId = cvId && cvId !== "0" ? cvId : undefined;
	const [entries, setEntries] = useState<AiAdviceEntry[]>([]);
	const [iaTabNonce, setIaTabNonce] = useState(0);

	// Résultats conservés du CV : seulement pour un CV enregistré (un CV neuf n’a pas d’historique).
	const listQuery = trpc.ai.listResults.useQuery(
		{ cvId: persistedCvId },
		{
			enabled: status === "authenticated" && !!persistedCvId,
			refetchOnWindowFocus: false,
			staleTime: Number.POSITIVE_INFINITY,
		},
	);
	const deleteResult = trpc.ai.deleteResult.useMutation();
	const clearResults = trpc.ai.clearResults.useMutation();
	const markApplied = trpc.ai.markRewriteApplied.useMutation();

	const attachResults = trpc.ai.attachResults.useMutation();

	// Changement de CV : on repart de zéro. CV neuf → enregistré : on garde la session et on
	// rattache à ce CV les résultats déjà générés (sinon ils resteraient orphelins en base).
	const lastCvId = useRef(persistedCvId);
	const entriesRef = useRef(entries);
	entriesRef.current = entries;
	// biome-ignore lint/correctness/useExhaustiveDependencies: déclenché par le seul changement de CV
	useEffect(() => {
		const previous = lastCvId.current;
		lastCvId.current = persistedCvId;
		if (previous === persistedCvId) return;
		if (previous) {
			setEntries([]);
			return;
		}
		if (persistedCvId && entriesRef.current.length > 0) {
			attachResults.mutate({
				cvId: persistedCvId,
				ids: entriesRef.current.map((e) => e.id),
			});
		}
	}, [persistedCvId]);

	useEffect(() => {
		const data = listQuery.data;
		if (!data) return;
		setEntries((prev) => mergeEntries(prev, data.map(aiResultToAdviceEntry)));
	}, [listQuery.data]);

	const pushResult = (result: AiResultLike) => {
		const entry = aiResultToAdviceEntry(result);
		setEntries((prev) => [entry, ...prev.filter((e) => e.id !== entry.id)]);
		setIaTabNonce((n) => n + 1);
	};

	const markRewriteApplied = (id: string) => {
		setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, rewriteApplied: true } : e)));
		markApplied.mutate({ id });
	};

	const removeAdvice = (id: string) => {
		setEntries((prev) => prev.filter((e) => e.id !== id));
		deleteResult.mutate({ id });
	};

	const clearAdvice = () => {
		setEntries([]);
		clearResults.mutate({ cvId: persistedCvId });
	};

	return (
		<AiAdviceContext.Provider
			value={{
				entries,
				pushResult,
				markRewriteApplied,
				removeAdvice,
				clearAdvice,
				iaTabNonce,
			}}
		>
			{children}
		</AiAdviceContext.Provider>
	);
};
