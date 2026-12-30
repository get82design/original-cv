import { TitleAppTwo } from "@/components/title/TitleAppTwo";
import { ModifSelectInput } from "@/features/cv-editor/component/custom-cv-input/ModifSelectInput";
import type { AiAdvicePanelProps } from "@/features/cv-editor/component/custom-cv-input/AiAdvicePanel";
import { CvModifTabs } from "@/features/cv-editor/component/custom-cv-input/CvModifTabs";
import { CvSaveOrRegisterButton } from "@/features/cv-editor/component/custom-cv-input/CvSaveOrRegisterButton";
import type { TemplateModule } from "@/services/schemas/cvTemplate.schema";
import type { CvFormValues } from "@/services/schemas/cvSave.schema";
import type { CvCoverLetter } from "@/services/schemas/cvCoverLetter.schema";
import type { CvMatchJob } from "@/services/schemas/cvMatchJob.schema";
import { Button } from "primereact/button";
import { MdInfoOutline } from "react-icons/md";
import { useCallback } from "react";

interface CvModifDockProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Sur XL le dock reste toujours visible ; sur LG il est repliable. */
	collapsible: boolean;
	/** Largeur et marge droite, voir `cvDockLayout`. */
	width: number;
	right: number;
	itemNoUse: TemplateModule[];
	addItem: (item: TemplateModule) => void;
	status: string;
	isSubmitting: boolean;
	getValues: () => CvFormValues;
	onDownloadClick?: () => void;
	onReopenCoverLetter?: ((coverLetter: CvCoverLetter) => void) | undefined;
	onReopenMatchJob?: ((match: CvMatchJob) => void) | undefined;
	onReopenMatchRomeFiche?: ((match: CvMatchJob) => void) | undefined;
	onReopenReview?: AiAdvicePanelProps["onReopenReview"];
	onReopenRewrite?: AiAdvicePanelProps["onReopenRewrite"];
}

export function CvModifDock({
	open,
	onOpenChange,
	collapsible,
	width,
	right,
	itemNoUse,
	addItem,
	status,
	isSubmitting,
	getValues,
	onDownloadClick,
	onReopenCoverLetter,
	onReopenMatchJob,
	onReopenMatchRomeFiche,
	onReopenReview,
	onReopenRewrite,
}: CvModifDockProps) {
	const showPanel = open || !collapsible;
	const openDock = useCallback(() => onOpenChange(true), [onOpenChange]);

	return (
		<>
			{collapsible && !open && (
				<Button
					outlined
					type="button"
					className="fixed z-40 bg-white dark:bg-gray-800 text-primary-color dark:text-primary-color-dark top-28 -right-11 rotate-270"
					onClick={() => onOpenChange(true)}
				>
					Modifications
				</Button>
			)}

			<aside
				id="modele-cv-modif"
				aria-hidden={!showPanel}
				style={{ width, right }}
				className={`fixed top-[88px] bottom-20 z-30 custom-bar flex flex-col gap-4 transition-transform duration-200 ease-out ${
					showPanel
						? "translate-x-0 pointer-events-auto"
						: "translate-x-[calc(100%+2rem)] pointer-events-none"
				}`}
			>
				{collapsible && (
					<div className="flex justify-end -mb-2 shrink-0">
						<Button
							type="button"
							text
							size="small"
							icon="pi pi-times"
							aria-label="Fermer le panneau"
							onClick={() => onOpenChange(false)}
						/>
					</div>
				)}

				<div className="shrink-0 shadow-md rounded-xl bg-white dark:bg-black relative p-0 border border-gray-100 dark:border-gray-800">
					<div style={{ height: "245px" }}>
						<div className="p-4">
							<TitleAppTwo
								firstPart="modifier la"
								secondPart="sélection"
								withSpace
								size="text-md"
							/>
							<ModifSelectInput />
						</div>
					</div>
				</div>

				<div className="flex-1 min-h-0 flex flex-col overflow-hidden rounded-xl shadow-md border border-gray-100 dark:border-gray-800 bg-white dark:bg-black">
					<CvModifTabs
						itemNoUse={itemNoUse}
						addItem={addItem}
						onIaTabRequested={openDock}
						onReopenCoverLetter={onReopenCoverLetter}
						onReopenMatchJob={onReopenMatchJob}
						onReopenMatchRomeFiche={onReopenMatchRomeFiche}
						onReopenReview={onReopenReview}
						onReopenRewrite={onReopenRewrite}
					/>
				</div>

				<div className="shrink-0 grid grid-cols-2 gap-2">
					<CvSaveOrRegisterButton
						status={status}
						isSubmitting={isSubmitting}
						getValues={getValues}
					/>
					<Button
						type="button"
						className="flex justify-center bg-primary hover:bg-primary-dark dark:bg-primary-dark dark:hover:bg-primary text-white dark:text-black font-semibold"
						// Libellé sur une ligne dans le dock étroit.
						style={{ paddingInline: 8 }}
						onClick={onDownloadClick}
					>
						Télécharger votre CV
					</Button>
				</div>
				{status !== "authenticated" && (
					<div className="shrink-0 flex gap-2 items-center -mt-3 text-sm text-gray-500">
						<MdInfoOutline className="w-4 h-4" />
						Créer un compte pour sauver votre cv
					</div>
				)}
			</aside>
		</>
	);
}
