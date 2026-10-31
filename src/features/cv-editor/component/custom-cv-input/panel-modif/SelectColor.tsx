import { RadioColorRhf } from "@/components/input/radio/RadioColorRhf";
import { FieldNameLayoutGeneral } from "@/features/cv-editor/utils/fields/fieldNameLayoutGeneral";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

interface SelectColorProps {
	watchSelectInput: { colorSelect: string };
	select: string;
	/** Libellé à gauche des boutons (panneau mobile compact). */
	inline?: boolean;
}

export const SelectColor = ({ watchSelectInput, select, inline = false }: SelectColorProps) => {
	const { watch } = useFormContext();
	const watchPrimaryColor = watch(FieldNameLayoutGeneral.primaryColor);
	const [primaryColor, setPrimaryColor] = useState("");
	useEffect(() => {
		if (watchPrimaryColor) {
			setPrimaryColor(`--${watchPrimaryColor.name}${watchPrimaryColor.primary}`);
		}
	}, [watchPrimaryColor]);
	return (
		<div className={inline ? "flex items-center gap-2" : "flex flex-col gap-2.5"}>
			<p className={`font-semibold text-xs ${inline ? "w-24 shrink-0" : ""}`}>Couleur :</p>
			<div className="w-full flex gap-1.5 items-center">
				<RadioColorRhf
					index={4}
					name={`${select}.colorSelect`}
					color={"--white"}
					value={"white"}
					checked={watchSelectInput?.colorSelect === "white"}
					swatchSize="sm"
				/>
				<RadioColorRhf
					index={1}
					name={`${select}.colorSelect`}
					color={"--black"}
					value={"black"}
					checked={watchSelectInput?.colorSelect === "black"}
					swatchSize="sm"
				/>
				<RadioColorRhf
					index={2}
					name={`${select}.colorSelect`}
					color={"--gray-700"}
					value={"gray"}
					checked={watchSelectInput?.colorSelect === "gray"}
					swatchSize="sm"
				/>
				{watch(`${select}.withPrimaryColor`) && watchPrimaryColor && (
					<RadioColorRhf
						index={3}
						name={`${select}.colorSelect`}
						color={primaryColor}
						value={"primaryColor"}
						checked={watchSelectInput?.colorSelect === "primaryColor"}
						swatchSize="sm"
					/>
				)}
			</div>
		</div>
	);
};
