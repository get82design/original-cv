import type { ReactNode } from "react";

/**
 * Applique la police du rôle (`--cv-font-headerTitle` / `--cv-font-headerSubTitle`) sans ajouter
 * de boîte à la mise en page (`display: contents` : la police reste héritée par les enfants).
 */
export const HeaderTitleFont = ({ children }: { children: ReactNode }) => (
	<div style={{ display: "contents", fontFamily: "var(--cv-font-headerTitle)" }}>{children}</div>
);

export const HeaderSubTitleFont = ({ children }: { children: ReactNode }) => (
	<div style={{ display: "contents", fontFamily: "var(--cv-font-headerSubTitle)" }}>{children}</div>
);
