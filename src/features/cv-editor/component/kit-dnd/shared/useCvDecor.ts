import { useMemo } from "react";
import { useFormContext } from "react-hook-form";
import {
	type DecorZone,
	decorOccupiesBottom,
	decorPadTopReserve,
	decorReservePx,
	decorsForZone,
	effectiveDecor,
	resolveDecorsForPage,
} from "@/features/cv-editor/utils/cvDecor";
import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";
import type { DecorItem } from "@/services/schemas/cvTemplate.schema";

/**
 * Décors du CV (`layout.decor` + ancien `sidebarFooter`), prêts pour les layouts :
 * réserve de pagination par colonne, et décors d'une page pour une zone.
 */
export function useCvDecor() {
	const { watch } = useFormContext();
	const decor = watch(FieldNameLayoutGeneral.decor) as readonly DecorItem[] | undefined;
	const sidebarFooter = watch(FieldNameLayoutGeneral.sidebarFooter) as boolean | undefined;

	return useMemo(() => {
		const all = effectiveDecor({ decor, sidebarFooter });
		const sidebarPad = decorPadTopReserve(all, "sidebar");
		const mainPad = decorPadTopReserve(all, "main");
		return {
			occupiesBottom: decorOccupiesBottom(all),
			// réserve de chaque page : bas de colonne (pied creusé) + espace en haut (`padTop`)
			sidebarReservePx: decorReservePx(all, "sidebar") + sidebarPad.everyPage,
			mainReservePx: decorReservePx(all, "main") + mainPad.everyPage,
			// `padTop` des décors de première page seulement : à ajouter à la hauteur du header
			sidebarFirstPagePadPx: sidebarPad.firstPageExtra,
			mainFirstPagePadPx: mainPad.firstPageExtra,
			forPage: (pageIndex: number, pageCount: number, zone: DecorZone) =>
				decorsForZone(resolveDecorsForPage(all, pageIndex, pageCount), zone),
		};
	}, [decor, sidebarFooter]);
}
