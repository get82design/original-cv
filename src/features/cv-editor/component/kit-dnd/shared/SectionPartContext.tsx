import { createContext, type PropsWithChildren, useContext, useMemo } from "react";

type SectionPartValue = {
	/** Suite d’une section commencée sur une page précédente : pas de titre. */
	isContinuation: boolean;
	/** Dernier morceau : porte le bouton « Ajouter ». */
	isLast: boolean;
	/** L’élément à cet index est-il affiché dans ce morceau ? */
	has: (index: number) => boolean;
};

const WHOLE_SECTION: SectionPartValue = { isContinuation: false, isLast: true, has: () => true };

const SectionPartContext = createContext<SectionPartValue>(WHOLE_SECTION);

/** Morceau de section affiché sur la page courante (section entière par défaut). */
export const useSectionPart = () => useContext(SectionPartContext);

export function SectionPartProvider({
	from,
	to,
	children,
}: PropsWithChildren<{ from: number; to: number | null }>) {
	const value = useMemo<SectionPartValue>(
		() => ({
			isContinuation: from > 0,
			isLast: to === null,
			has: (index) => index >= from && (to === null || index < to),
		}),
		[from, to],
	);
	return <SectionPartContext.Provider value={value}>{children}</SectionPartContext.Provider>;
}
