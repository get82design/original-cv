import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { useState } from "react";

type PromoCodeFieldProps = {
	/** Code actuellement appliqué (null = aucun) */
	appliedCode: string | null;
	onApply: (code: string | null) => void;
	/** Refus du serveur pour le code appliqué */
	error?: string | null;
	/** Message neutre (ex. code battu par une promo plus avantageuse) */
	info?: string | null;
	disabled?: boolean;
};

/** Saisie d'un code promo : le serveur valide et calcule le prix, ce champ ne fait que transmettre. */
export const PromoCodeField = ({
	appliedCode,
	onApply,
	error,
	info,
	disabled = false,
}: PromoCodeFieldProps) => {
	const [value, setValue] = useState("");

	const apply = () => {
		const code = value.trim();
		if (code) onApply(code);
	};

	return (
		<div className="flex flex-col gap-1">
			<div className="flex items-center gap-2">
				<InputText
					value={value}
					onChange={(e) => setValue(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter") {
							e.preventDefault();
							apply();
						}
					}}
					placeholder="Code promo"
					aria-label="Code promo"
					maxLength={40}
					disabled={disabled}
					className="p-inputtext-sm w-40"
				/>
				<Button
					type="button"
					label="Appliquer"
					size="small"
					outlined
					disabled={disabled || value.trim() === ""}
					onClick={apply}
				/>
				{appliedCode ? (
					<Button
						type="button"
						label="Retirer"
						size="small"
						text
						disabled={disabled}
						onClick={() => {
							setValue("");
							onApply(null);
						}}
					/>
				) : null}
			</div>
			{error ? <p className="m-0 text-xs text-red-600 dark:text-red-400">{error}</p> : null}
			{!error && info ? (
				<p className="m-0 text-xs text-zinc-500 dark:text-zinc-400">{info}</p>
			) : null}
		</div>
	);
};
