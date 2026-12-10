import { useEffect, useState } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { Accordion, AccordionTab } from "primereact/accordion";
import Image from "next/image";
import { CV_TIP_GROUPS, type CvTip, type CvTipMedia } from "./cvTips";
import { CV_ONBOARDING_STEPS } from "./cvOnboarding";

/** Bascule light/dark en CSS : pas de hook, donc pas de flash à l'hydratation. */
const TipIllustration = ({ media }: { media: CvTipMedia }) => {
	const layout = media.layout ?? "stack";
	// Ombre en clair seulement : en sombre elle ne se voit pas et alourdit.
	const className = "h-auto w-full rounded-md shadow-md dark:shadow-none";
	const wrapperClassName =
		layout === "side"
			? "mt-1 w-full max-w-md sm:mt-0 sm:w-64 sm:shrink-0"
			: layout === "center"
				? "mx-auto mt-2.5 w-full max-w-xl"
				: "mt-2.5 w-full max-w-md";
	return (
		<div className={wrapperClassName}>
			<Image
				src={media.src}
				alt={media.alt}
				width={media.width}
				height={media.height}
				className={media.srcDark ? `${className} dark:hidden` : className}
			/>
			{media.srcDark && (
				<Image
					src={media.srcDark}
					alt={media.alt}
					width={media.width}
					height={media.height}
					className={`${className} hidden dark:block`}
				/>
			)}
		</div>
	);
};

/** Texte + illustration d'un tip ; `layout: "side"` met l'image à côté du texte dès `sm`. */
const TipContent = ({ tip }: { tip: CvTip }) => {
	const text = (
		<>
			<p className="m-0 text-sm font-semibold">{tip.title}</p>
			<p className="m-0 mt-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-400">{tip.text}</p>
		</>
	);
	if (!tip.media) return text;
	if (tip.media.layout === "side") {
		return (
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
				<div className="min-w-0 flex-1">{text}</div>
				<TipIllustration media={tip.media} />
			</div>
		);
	}
	return (
		<>
			{text}
			<TipIllustration media={tip.media} />
		</>
	);
};

const AccordionHeader = ({ icon, title }: { icon: string; title: string }) => (
	<span className="inline-flex items-center gap-2 text-sm font-semibold">
		<i className={`${icon} text-sm`} aria-hidden />
		{title}
	</span>
);

interface DialogCvTipsProps {
	visible: boolean;
	onHide: () => void;
}

export const DialogCvTips = ({ visible, onHide }: DialogCvTipsProps) => {
	const [activeIndex, setActiveIndex] = useState<number | number[] | null>(0);

	useEffect(() => {
		if (visible) setActiveIndex(0);
	}, [visible]);

	const footer = (
		<div className="flex justify-end">
			<Button
				type="button"
				label="J’ai compris"
				onClick={onHide}
				className="bg-primary hover:bg-primary-dark dark:bg-primary-dark dark:hover:bg-primary text-white dark:text-black font-semibold"
			/>
		</div>
	);

	return (
		<Dialog
			visible={visible}
			onHide={onHide}
			header="Quelques tips"
			style={{ width: "840px", maxWidth: "96vw" }}
			className="dialog-cv-tips"
			contentClassName="!px-3 md:!px-6"
			footer={footer}
		>
			<div className="flex flex-col gap-3 p-0 md:gap-4 md:p-2 text-zinc-900 dark:text-zinc-100">
				<p className="m-0 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
					Guide de l’éditeur et repères pour un CV qui passe le premier filtre — disponible à tout
					moment via le SpeedDial.
				</p>

				<Accordion
					activeIndex={activeIndex}
					onTabChange={(e) => setActiveIndex(e.index)}
					className="cv-tips-accordion"
				>
					{/* Même contenu que le stepper 1ère utilisation — source unique `cvOnboarding.ts`. */}
					<AccordionTab
						header={<AccordionHeader icon="pi pi-compass" title="Guide de l’éditeur" />}
					>
						<ul className="m-0 p-0 list-none flex flex-col gap-2">
							{CV_ONBOARDING_STEPS.map((step) => (
								<li
									key={step.id}
									className="rounded-lg border border-zinc-200 bg-white px-3.5 py-3 dark:border-zinc-700 dark:bg-zinc-900"
								>
									<p className="m-0 flex items-center gap-2 text-sm font-semibold">
										<i
											className={`${step.icon} text-primary dark:text-primary-dark text-sm`}
											aria-hidden
										/>
										{step.title}
									</p>
									<p className="m-0 mt-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-400">
										{step.text}
									</p>
								</li>
							))}
						</ul>
					</AccordionTab>

					{CV_TIP_GROUPS.map((group) => (
						<AccordionTab
							key={group.id}
							header={<AccordionHeader icon={group.icon} title={group.title} />}
						>
							<ul className="m-0 p-0 list-none flex flex-col gap-2">
								{group.tips.map((tip) => (
									<li
										key={tip.id}
										className="rounded-lg border border-zinc-200 bg-white px-3.5 py-3 dark:border-zinc-700 dark:bg-zinc-900"
									>
										<TipContent tip={tip} />
									</li>
								))}
							</ul>
						</AccordionTab>
					))}
				</Accordion>
			</div>
		</Dialog>
	);
};
