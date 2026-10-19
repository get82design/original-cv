import type { JSX } from "react";
import type { CV } from "../../CompoPage";
import Image from "next/image";

interface PreviewImageProps {
	cv: CV;
	action?: JSX.Element;
	width: string;
	/** Où placer `action` : centré sur un voile (défaut) ou en haut à droite (icônes). */
	actionPosition?: "center" | "top-right";
	/** Actions toujours visibles (écrans sans survol). */
	alwaysShowAction?: boolean;
}

export const PreviewImage = ({
	cv,
	action,
	width,
	actionPosition = "center",
	alwaysShowAction = false,
}: PreviewImageProps) => {
	const name = cv.template?.name ?? "";
	const src = cv.previewUrl ?? `/assets/img/${name}.png`;
	const isRemote = /^https?:\/\//i.test(src);

	return (
		<div className={`${width} relative shadow-md group overflow-hidden rounded`}>
			<Image
				key={src}
				src={src}
				width={794}
				height={1123}
				alt={cv.title}
				unoptimized={isRemote}
				className="w-full aspect-[1/1.414] object-cover object-top bg-gray-100"
				onError={(e) => {
					e.currentTarget.style.visibility = "hidden";
				}}
			/>
			<p className="absolute bottom-0 left-0 right-0 text-center text-sm font-medium truncate px-2 py-1">
				{cv.title}
			</p>
			{action && (
				<div
					className={
						actionPosition === "top-right"
							? `absolute top-2 right-2 z-10 flex flex-col gap-1 transition ${alwaysShowAction ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"}`
							: "absolute inset-0 flex flex-col justify-center items-center gap-2 opacity-0 group-hover:opacity-100 bg-black/30 transition"
					}
				>
					{action}
				</div>
			)}
		</div>
	);
};
