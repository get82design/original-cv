import { useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import type { StylePhoto } from "@/services/schemas/cvTemplate.schema";
import { PhotoCropDialog } from "./PhotoCropDialog";
import {
	fileToPhotoDataUrl,
	type PhotoBorderLayout,
	photoGeometry,
	resolvePhotoBorder,
	resolvePhotoSrc,
} from "./photoUtils";

type PhotoFieldProps = {
	/** Chemin RHF (ex. `photo` ou FieldNameCv.photo) */
	name: string;
	stylePhoto?: StylePhoto | null;
	/** Taille en px (carré). */
	size?: number;
	editable?: boolean;
	className?: string;
	ariaLabel?: string;
};

export function PhotoField({
	name,
	stylePhoto = "circle",
	size = 130,
	editable = true,
	className = "",
	ariaLabel = "Photo de profil",
}: PhotoFieldProps) {
	const { watch, setValue } = useFormContext();
	const photo = watch(name) as string | null | undefined;
	const inputRef = useRef<HTMLInputElement | null>(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [cropSrc, setCropSrc] = useState<string | null>(null);
	const hasPhoto = typeof photo === "string" && photo.trim() !== "";

	// Bordure définie par le template (CV uniquement : hors éditeur de CV, ces champs n'existent pas).
	const layoutBorder = watch("layoutGeneral.layout.photoBorder") as PhotoBorderLayout | undefined;
	const primary = watch("layoutGeneral.defaultStyles.primaryColor") as
		| { name?: string; primary?: string }
		| undefined;
	const border = resolvePhotoBorder(
		layoutBorder,
		primary?.name ? `${primary.name}${primary.primary ?? ""}` : null,
	);
	const geometry = photoGeometry(stylePhoto, size, border?.width ?? 0);
	const photoImage = {
		backgroundImage: `url(${resolvePhotoSrc(photo)})`,
		backgroundPosition: "center",
		backgroundSize: "cover",
	} as const;

	const openPicker = () => {
		if (!editable || busy) return;
		inputRef.current?.click();
	};

	const onFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;

		setBusy(true);
		setError(null);
		try {
			// la photo n'est enregistrée qu'après validation du cadrage
			setCropSrc(await fileToPhotoDataUrl(file));
		} catch (err) {
			setError(err instanceof Error ? err.message : "Import de la photo impossible.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className={`relative inline-flex flex-col items-center gap-1 ${className}`}>
			<button
				type="button"
				disabled={!editable || busy}
				aria-label={ariaLabel}
				onClick={openPicker}
				style={{
					width: `${geometry.boxSize}px`,
					height: `${geometry.boxSize}px`,
					// avec bordure : le bouton porte la couleur de la bordure, l'image est dans le <span>
					...(border ? { backgroundColor: border.color } : photoImage),
					...(geometry.clipPath ? { clipPath: geometry.clipPath } : {}),
					cursor: editable ? "pointer" : "default",
					opacity: busy ? 0.7 : 1,
				}}
				className={`relative border-0 bg-white p-0 ${geometry.className}`}
			>
				{border ? (
					<span
						aria-hidden
						className={`absolute ${geometry.className}`}
						style={{
							inset: geometry.innerInset,
							...photoImage,
							...(geometry.clipPath ? { clipPath: geometry.clipPath } : {}),
						}}
					/>
				) : null}
			</button>
			{editable ? (
				<input
					ref={inputRef}
					type="file"
					accept="image/jpeg,image/png,image/webp,image/*"
					className="hidden"
					onChange={(e) => {
						void onFileChange(e);
					}}
				/>
			) : null}
			{editable && hasPhoto ? (
				<button
					type="button"
					aria-label="Recentrer la photo"
					title="Recentrer la photo"
					data-preview-ignore="true"
					disabled={busy}
					onPointerDown={(e) => e.stopPropagation()}
					onClick={(e) => {
						e.stopPropagation();
						setCropSrc(photo as string);
					}}
					className="absolute right-0 bottom-0 flex size-6 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white p-0 text-gray-700 shadow"
				>
					<i className="pi pi-arrows-alt text-[10px]" aria-hidden />
				</button>
			) : null}
			{editable ? (
				// le dialogue est monté en portail : on coupe la remontée React vers le DnD / le wrapper du header
				// biome-ignore lint/a11y/noStaticElementInteractions: simple barrière d'événements, pas un contrôle
				<div
					onPointerDown={(e) => e.stopPropagation()}
					onClick={(e) => e.stopPropagation()}
					onKeyDown={(e) => e.stopPropagation()}
				>
					<PhotoCropDialog
						src={cropSrc}
						stylePhoto={stylePhoto}
						onCancel={() => setCropSrc(null)}
						onValidate={(dataUrl) => {
							setValue(name, dataUrl, { shouldDirty: true, shouldTouch: true });
							setCropSrc(null);
						}}
					/>
				</div>
			) : null}
			{error ? (
				<p className="m-0 max-w-[10rem] text-center text-[10px] text-red-500">{error}</p>
			) : null}
		</div>
	);
}
