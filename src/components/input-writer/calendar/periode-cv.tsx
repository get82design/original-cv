import { useCreateCvContext } from "@/features/cv-editor/component/context/CreateCvContext";
import { useCvPrintChrome } from "@/features/cv-editor/print/CvPrintChromeContext";
import { isPrintEmpty } from "@/features/cv-editor/print/isPrintEmpty";
import { useInputCvColor } from "@/features/cv-editor/utils/utilsCv/color";
import { dateToStringMonthYear, formatPeriodeCv, parsePeriodeCv } from "@/utils/date";
import { useChangeTextFormat } from "@/features/cv-editor/utils/utilsCv/font";
import type { BaseTextSettings } from "@/services/schemas/cvTemplate.schema";
import { useMediaQuery } from "@utils/useWindowWidth";
import { Button } from "primereact/button";
import { Calendar } from "primereact/calendar";
import type { InputTextProps as PrimeInputTextProps } from "primereact/inputtext";
import { InputText as PrimeInputText } from "primereact/inputtext";
import { OverlayPanel } from "primereact/overlaypanel";
import { Sidebar } from "primereact/sidebar";
import { TabPanel, TabView } from "primereact/tabview";
import type { Nullable } from "primereact/ts-helpers";
import { useRef, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";

interface DataInputProps {
	model: BaseTextSettings;
	changeSize: "1px" | "2px" | "4px";
}

interface InputTextProps extends PrimeInputTextProps {
	name: string;
	className?: string;
	dataInput: DataInputProps;
	textAlign?: "left" | "center" | "right";
	textColor?: string;
	fieldName: string;
	afficherCacher: string;
}

interface PeriodeDateProps {
	//   start: { year?: number; month?: number };
	start: Nullable<string | Date | Date[]>;
	end: Nullable<string | Date | Date[]>;
}

interface PeriodePickerProps {
	periode: PeriodeDateProps;
	setPeriode: (periode: PeriodeDateProps) => void;
	maxDate: Date;
	onCancel: () => void;
	onValidate: () => void;
}

/** Sélecteur de période (début / fin), partagé entre le panneau flottant et la feuille mobile. */
const PeriodePicker = ({
	periode,
	setPeriode,
	maxDate,
	onCancel,
	onValidate,
}: PeriodePickerProps) => (
	<>
		<TabView>
			<TabPanel
				headerClassName="w-1/2"
				header={periode.start ? `De ${dateToStringMonthYear(periode.start as Date)}` : "De"}
			>
				<div className="w-full flex gap-2">
					<Calendar
						className="w-full"
						view="month"
						dateFormat="MM"
						maxDate={maxDate}
						value={periode.start as Date}
						onChange={(e) =>
							setPeriode({
								...periode,
								//   start: { year: e.year, month: e.month },
								start: e.value,
							})
						}
						inline
					/>
				</div>
			</TabPanel>
			<TabPanel
				headerClassName="w-1/2"
				header={`à ${
					periode.end
						? periode.end === "aujourd'hui"
							? "aujourd'hui"
							: dateToStringMonthYear(periode.end as Date)
						: ""
				}`}
			>
				<div className="w-full">
					<Button className="w-full" onClick={() => setPeriode({ ...periode, end: "aujourd'hui" })}>
						Encore en poste
					</Button>
					<Calendar
						className="w-full"
						view="month"
						dateFormat="MM"
						maxDate={maxDate}
						value={periode.end as Date}
						onChange={(e) =>
							setPeriode({
								...periode,
								//   start: { year: e.year, month: e.month },
								end: e.value,
							})
						}
						inline
					/>
				</div>
			</TabPanel>
		</TabView>
		<div className="mt-2 w-full flex justify-between">
			<Button onClick={onCancel}>Annuler</Button>
			<Button
				disabled={!periode.start && (!periode.end || periode.end === "aujourd'hui")}
				onClick={onValidate}
			>
				Valider
			</Button>
		</div>
	</>
);

export const PeriodeCv = ({
	name,
	className = "",
	dataInput,
	textAlign = "left",
	textColor = "black",
	fieldName,
	afficherCacher,
	...props
}: InputTextProps) => {
	const { control, watch } = useFormContext();
	const isPrint = useCvPrintChrome() != null;
	const op = useRef<OverlayPanel>(null);
	// < md : feuille depuis le bas (le panneau flottant serait décalé par la mise à l’échelle du CV)
	const isMd = useMediaQuery("(min-width: 768px)");
	const [sheetOpen, setSheetOpen] = useState(false);
	const { getSize, getWeight } = useChangeTextFormat(dataInput);
	const { setSelectModifInput, setSelectInputForm } = useCreateCvContext();

	const color = useInputCvColor(textColor);

	const today = new Date();
	const lastMonth = today.getMonth();
	const lastYear = today.getFullYear();
	const maxDate = new Date();
	maxDate.setMonth(lastMonth);
	maxDate.setFullYear(lastYear);

	const [periode, setPeriode] = useState<PeriodeDateProps>({
		start: null,
		end: null,
	});

	// Une seule date choisie : période d’un seul mois
	const debut = (periode.start ?? (periode.end === "aujourd'hui" ? null : periode.end)) as Date;
	const fin = (periode.end ?? periode.start) as Date | "aujourd'hui";
	const datePeriode = formatPeriodeCv(debut, fin === "aujourd'hui" ? null : fin);

	const hidePicker = () => {
		if (isMd) op.current?.hide();
		else setSheetOpen(false);
	};

	// PDF : pas de « Période » grisé pour un champ vide
	if (isPrint && isPrintEmpty(watch(name))) return null;

	return (
		<div className={`card w-full flex justify-center ${className}`}>
			<Controller
				name={name}
				control={control}
				render={({ field }) => {
					const picker = (
						<PeriodePicker
							periode={periode}
							setPeriode={setPeriode}
							maxDate={maxDate}
							onCancel={hidePicker}
							onValidate={() => {
								hidePicker();
								field.onChange(datePeriode);
							}}
						/>
					);
					return (
						<>
							<PrimeInputText
								{...field}
								className={"w-full"}
								value={field.value}
								onChange={field.onChange}
								style={{
									padding: "0px",
									border: "none",
									boxShadow: "none",
									fontSize: getSize(),
									fontWeight: getWeight(),
									backgroundColor: "transparent",
									textAlign: textAlign,
									color: `var(--${color})`,
									fontFamily: "inherit",
								}}
								onClick={(e) => {
									// Préremplit le sélecteur avec la valeur déjà saisie (ou le remet à zéro)
									setPeriode(parsePeriodeCv(field.value) ?? { start: null, end: null });
									if (isMd) op.current?.toggle(e);
									else setSheetOpen(true);
									setSelectInputForm(afficherCacher);
									setSelectModifInput(fieldName);
								}}
								{...props}
							/>
							{isMd ? (
								<OverlayPanel
									ref={op}
									className="cv-periode-overlay"
									style={{ width: "min(600px, calc(100vw - 2rem))" }}
								>
									{picker}
								</OverlayPanel>
							) : (
								<Sidebar
									visible={sheetOpen}
									position="bottom"
									onHide={() => setSheetOpen(false)}
									header="Période"
									style={{ height: "auto", maxHeight: "90vh" }}
									className="cv-periode-overlay"
								>
									{picker}
								</Sidebar>
							)}
						</>
					);
				}}
			/>
		</div>
	);
};
