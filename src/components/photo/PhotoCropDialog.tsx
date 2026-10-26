import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { Slider } from "primereact/slider";
import { useEffect, useRef, useState } from "react";
import type { StylePhoto } from "@/services/schemas/cvTemplate.schema";
import {
	cropPhotoDataUrl,
	DEFAULT_PHOTO_CROP,
	movePhotoCrop,
	normalizePhotoCrop,
	PHOTO_MAX_ZOOM,
	type PhotoCrop,
	photoCropRect,
	photoStyleClassName,
	readImageSize,
} from "./photoUtils";

/** Côté (px) de la zone de cadrage affichée. */
const PREVIEW = 280;

type PhotoCropDialogProps = {
	/** Image à recadrer (data URL) ; `null` = dialogue fermé. */
	src: string | null;
	stylePhoto?: StylePhoto | null;
	onCancel: () => void;
	onValidate: (dataUrl: string) => void;
};

export function PhotoCropDialog({ src, stylePhoto, onCancel, onValidate }: PhotoCropDialogProps) {
	const [size, setSize] = useState<{ width: number; height: number } | null>(null);
	const [crop, setCrop] = useState<PhotoCrop>(DEFAULT_PHOTO_CROP);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const drag = useRef<{ x: number; y: number } | null>(null);

	useEffect(() => {
		setSize(null);
		setCrop(DEFAULT_PHOTO_CROP);
		setError(null);
		if (!src) return;
		let cancelled = false;
		readImageSize(src)
			.then((s) => {
				if (!cancelled) setSize(s);
			})
			.catch((err) => {
				if (!cancelled) setError(err instanceof Error ? err.message : "Image illisible.");
			});
		return () => {
			cancelled = true;
		};
	}, [src]);

	const rect = size ? photoCropRect(size.width, size.height, crop) : null;
	// pixels d'affichage par pixel source
	const scale = rect ? PREVIEW / rect.side : 1;

	const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
		drag.current = { x: e.clientX, y: e.clientY };
		e.currentTarget.setPointerCapture(e.pointerId);
	};
	const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
		if (!drag.current || !size) return;
		const dx = (e.clientX - drag.current.x) / scale;
		const dy = (e.clientY - drag.current.y) / scale;
		drag.current = { x: e.clientX, y: e.clientY };
		setCrop((c) => movePhotoCrop(size.width, size.height, c, dx, dy));
	};
	const endDrag = () => {
		drag.current = null;
	};

	const onZoom = (zoom: number) => {
		if (!size) return;
		setCrop((c) => normalizePhotoCrop(size.width, size.height, { ...c, zoom }));
	};

	const validate = async () => {
		if (!src) return;
		setSaving(true);
		setError(null);
		try {
			onValidate(await cropPhotoDataUrl(src, crop));
		} catch (err) {
			setError(err instanceof Error ? err.message : "Recadrage impossible.");
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog
			header="Recentrer la photo"
			visible={src !== null}
			onHide={onCancel}
			style={{ width: "min(92vw, 26rem)" }}
			className="dialog-photo-crop"
			draggable={false}
			resizable={false}
			footer={
				<div className="flex w-full justify-end gap-2">
					<Button type="button" label="Annuler" severity="secondary" text onClick={onCancel} />
					<Button
						type="button"
						label="Valider"
						loading={saving}
						disabled={!size}
						onClick={() => {
							void validate();
						}}
					/>
				</div>
			}
		>
			<div className="flex flex-col items-center gap-3 text-zinc-900 dark:text-zinc-100">
				<div
					role="presentation"
					className="relative cursor-grab touch-none select-none overflow-hidden bg-zinc-200 active:cursor-grabbing dark:bg-zinc-800"
					style={{ width: PREVIEW, height: PREVIEW }}
					onPointerDown={onPointerDown}
					onPointerMove={onPointerMove}
					onPointerUp={endDrag}
					onPointerCancel={endDrag}
				>
					{src && size && rect ? (
						// biome-ignore lint/performance/noImgElement: data URL locale, next/image inutile
						<img
							src={src}
							alt=""
							draggable={false}
							className="pointer-events-none absolute max-w-none"
							style={{
								width: size.width * scale,
								height: size.height * scale,
								left: -rect.x * scale,
								top: -rect.y * scale,
							}}
						/>
					) : null}
					{/* masque : assombrit tout ce qui sort de la forme de la photo */}
					<div
						aria-hidden
						className={`pointer-events-none absolute inset-0 ${stylePhoto === "diamond" ? "" : photoStyleClassName(stylePhoto)}`}
						style={{
							boxShadow: "0 0 0 999px rgba(0,0,0,0.45)",
							outline: "2px solid rgba(255,255,255,0.9)",
						}}
					/>
				</div>
				<div className="flex w-full items-center gap-3">
					<i className="pi pi-search-minus text-sm" aria-hidden />
					<Slider
						className="flex-1"
						aria-label="Zoom"
						min={1}
						max={PHOTO_MAX_ZOOM}
						step={0.01}
						value={crop.zoom}
						onChange={(e) => onZoom(e.value as number)}
						disabled={!size}
					/>
					<i className="pi pi-search-plus text-sm" aria-hidden />
				</div>
				<p className="m-0 text-center text-xs text-zinc-500 dark:text-zinc-400">
					Glissez l'image pour la déplacer, utilisez le curseur pour zoomer.
				</p>
				{error ? <p className="m-0 text-center text-xs text-red-500">{error}</p> : null}
			</div>
		</Dialog>
	);
}
