import { type ReactNode, useEffect, useRef, useState } from "react";
import { CV_PAGE_WIDTH, cvPageScaleForWidth } from "../utils/cvPage";

type CvMobileScalerProps = {
	/** Actif sous le breakpoint lg : la feuille A4 est réduite pour tenir en largeur. */
	enabled: boolean;
	children: ReactNode;
};

/**
 * Mode dégradé mobile : affiche la feuille A4 (largeur fixe) à l’échelle de l’écran.
 * Le wrapper est toujours rendu (même désactivé) pour ne pas remonter l’éditeur au changement de breakpoint.
 */
export function CvMobileScaler({ enabled, children }: CvMobileScalerProps) {
	const outerRef = useRef<HTMLDivElement>(null);
	const innerRef = useRef<HTMLDivElement>(null);
	const [scale, setScale] = useState(1);
	const [innerHeight, setInnerHeight] = useState(0);

	useEffect(() => {
		const outer = outerRef.current;
		const inner = innerRef.current;
		if (!enabled || !outer || !inner) return;

		const measure = () => {
			setScale(cvPageScaleForWidth(outer.clientWidth));
			// offsetHeight : hauteur de layout, non affectée par le transform.
			setInnerHeight(inner.offsetHeight);
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(outer);
		ro.observe(inner);
		return () => ro.disconnect();
	}, [enabled]);

	if (!enabled) {
		return (
			<div ref={outerRef}>
				<div ref={innerRef}>{children}</div>
			</div>
		);
	}

	return (
		<div
			ref={outerRef}
			className="w-full overflow-hidden"
			style={{ height: innerHeight ? innerHeight * scale : undefined }}
		>
			<div
				ref={innerRef}
				style={{
					width: CV_PAGE_WIDTH,
					transform: `scale(${scale})`,
					transformOrigin: "top left",
				}}
			>
				{children}
			</div>
		</div>
	);
}
