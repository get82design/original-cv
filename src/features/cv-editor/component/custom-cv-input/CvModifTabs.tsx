import { TabPanel, TabView } from "primereact/tabview";
import { useEffect, useState } from "react";
import { useAiAdvice } from "@/features/cv-editor/component/context/AiAdviceContext";
import {
	AiAdvicePanel,
	type AiAdvicePanelProps,
} from "@/features/cv-editor/component/custom-cv-input/AiAdvicePanel";
import { ModifMiseEnPage } from "@/features/cv-editor/component/custom-cv-input/ModifMiseEnPAge";
import { SectionNoUse } from "@/features/cv-editor/component/custom-cv-input/SectionNoUse";
import { SelectTemplate } from "@/features/cv-editor/component/custom-cv-input/SelectTemplate";
import type { CvCoverLetter } from "@/services/schemas/cvCoverLetter.schema";
import type { CvMatchJob } from "@/services/schemas/cvMatchJob.schema";
import type { TemplateModule } from "@/services/schemas/cvTemplate.schema";

const TAB_IA_INDEX = 3; // Page=0, Sections=1, Modèles=2, IA=3

export interface CvModifTabsProps {
	itemNoUse: TemplateModule[];
	addItem: (item: TemplateModule) => void;
	/** Appelé quand un nouveau conseil IA demande l’onglet IA (ex. ouvrir le panneau). */
	onIaTabRequested?: () => void;
	onReopenCoverLetter?: ((coverLetter: CvCoverLetter) => void) | undefined;
	onReopenMatchJob?: ((match: CvMatchJob) => void) | undefined;
	onReopenMatchRomeFiche?: ((match: CvMatchJob) => void) | undefined;
	onReopenReview?: AiAdvicePanelProps["onReopenReview"];
	onReopenRewrite?: AiAdvicePanelProps["onReopenRewrite"];
}

/** Onglets Page / Sections / Modèles / IA, partagés par le dock desktop et la feuille mobile. */
export function CvModifTabs({
	itemNoUse,
	addItem,
	onIaTabRequested,
	onReopenCoverLetter,
	onReopenMatchJob,
	onReopenMatchRomeFiche,
	onReopenReview,
	onReopenRewrite,
}: CvModifTabsProps) {
	const { entries, iaTabNonce } = useAiAdvice();
	const showIaTab = entries.length > 0;
	const [activeIndex, setActiveIndex] = useState(0);

	useEffect(() => {
		if (iaTabNonce > 0 && showIaTab) {
			setActiveIndex(TAB_IA_INDEX);
			onIaTabRequested?.();
		}
	}, [iaTabNonce, showIaTab, onIaTabRequested]);

	useEffect(() => {
		if (!showIaTab && activeIndex === TAB_IA_INDEX) {
			setActiveIndex(0);
		}
	}, [showIaTab, activeIndex]);

	return (
		<TabView
			className="cv-modif-tabview flex flex-col h-full min-h-0 rounded-xl"
			id="panel-modif-cv"
			activeIndex={activeIndex}
			onTabChange={(e) => setActiveIndex(e.index)}
		>
			<TabPanel
				header="Page"
				headerClassName="text-sm flex justify-center text-center whitespace-nowrap"
				contentClassName="py-2 px-1"
			>
				<ModifMiseEnPage />
			</TabPanel>
			<TabPanel
				header="Sections"
				headerClassName="text-sm flex justify-center text-center whitespace-nowrap"
				contentClassName="py-2 px-1"
			>
				<SectionNoUse itemNoUse={itemNoUse} addItem={addItem} />
			</TabPanel>
			<TabPanel
				header="Modèles"
				headerClassName="text-sm flex justify-center text-center whitespace-nowrap"
				contentClassName="py-2 px-1"
			>
				<SelectTemplate />
			</TabPanel>
			{showIaTab ? (
				<TabPanel
					header={`IA (${entries.length})`}
					headerClassName="text-sm flex justify-center text-center whitespace-nowrap"
					contentClassName="py-2 px-1"
				>
					<AiAdvicePanel
						onReopenCoverLetter={onReopenCoverLetter}
						onReopenMatchJob={onReopenMatchJob}
						onReopenMatchRomeFiche={onReopenMatchRomeFiche}
						onReopenReview={onReopenReview}
						onReopenRewrite={onReopenRewrite}
					/>
				</TabPanel>
			) : null}
		</TabView>
	);
}
