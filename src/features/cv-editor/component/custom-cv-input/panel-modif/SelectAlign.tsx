import { SelectButtonRhf } from "@/components/input/select-button/SelectButton";

interface SelectAlignProps {
	watchSelectInput: { textAlign: "left" | "center" | "right" | "justify" };
	select: string;
	/** Libellé à gauche des boutons (panneau mobile compact). */
	inline?: boolean;
}

interface JustifyOption {
	icon: string;
	value: string;
}

export const SelectAlign = ({ watchSelectInput, select, inline = false }: SelectAlignProps) => {
	const justifyOptions: JustifyOption[] = [
		{ icon: "pi pi-align-left", value: "left" },
		{ icon: "pi pi-align-center", value: "center" },
		{ icon: "pi pi-align-right", value: "right" },
		{ icon: "pi pi-align-justify", value: "justify" },
	];
	const justifyTemplate = (option: JustifyOption) => {
		return (
			<span className="inline-flex items-center justify-center leading-none">
				<i className={`${option.icon} text-sm`}></i>
			</span>
		);
	};
	return (
		<div className={inline ? "flex items-center gap-2" : "flex flex-col gap-1"}>
			<p className={`font-semibold text-xs ${inline ? "w-24 shrink-0" : ""}`}>Alignement :</p>
			<SelectButtonRhf
				className="shadow-none panel-modification"
				value={watchSelectInput?.textAlign}
				name={`${select}.textAlign`}
				itemTemplate={justifyTemplate}
				optionLabel={"value"}
				options={justifyOptions}
				pt={{ button: { className: "p-button-sm text-xs py-1.5 px-2.5 min-h-[2rem]" } }}
			/>
		</div>
	);
};
