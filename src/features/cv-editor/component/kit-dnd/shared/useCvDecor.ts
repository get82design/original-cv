import { useMemo } from "react";
import { useFormContext } from "react-hook-form";
import {
	type DecorZone,
	decorOccupiesBottom,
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
		return {
			occupiesBottom: decorOccupiesBottom(all),
			sidebarReservePx: decorReservePx(all, "sidebar"),
			mainReservePx: decorReservePx(all, "main"),
			forPage: (pageIndex: number, pageCount: number, zone: DecorZone) =>
				decorsForZone(resolveDecorsForPage(all, pageIndex, pageCount), zone),
		};
	}, [decor, sidebarFooter]);
}
