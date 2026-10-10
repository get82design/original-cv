import { createContext, type PropsWithChildren, useContext } from "react";

type CvPrintChromeValue = {
	/** Afficher CvSignature dans CvPageShell (export gratuit). */
	showSignature: boolean;
};

const CvPrintChromeContext = createContext<CvPrintChromeValue | null>(null);

export const useCvPrintChrome = () => useContext(CvPrintChromeContext);

export const CvPrintChromeProvider = ({
	children,
	showSignature,
}: PropsWithChildren<{ showSignature: boolean }>) => (
	<CvPrintChromeContext.Provider value={{ showSignature }}>
		{children}
	</CvPrintChromeContext.Provider>
);
