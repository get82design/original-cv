import { Sidebar } from "primereact/sidebar";
import { MdInfoOutline } from "react-icons/md";
import { CvModifTabs, type CvModifTabsProps } from "./CvModifTabs";
import { CvSaveOrRegisterButton } from "./CvSaveOrRegisterButton";
import type { CvFormValues } from "@/services/schemas/cvSave.schema";

interface CvMobileModifSheetProps extends CvModifTabsProps {
	visible: boolean;
	onHide: () => void;
	status: string;
	isSubmitting: boolean;
	getValues: () => CvFormValues;
}

/** Mobile (< lg) : mêmes onglets que le dock desktop, dans une feuille ouverte depuis le bas. */
export function CvMobileModifSheet({
	visible,
	onHide,
	status,
	isSubmitting,
	getValues,
	...tabsProps
}: CvMobileModifSheetProps) {
	return (
		<Sidebar
			visible={visible}
			position="bottom"
			onHide={onHide}
			header="Modifier mon CV"
			style={{ height: "75vh" }}
			className="bg-white dark:bg-black"
		>
			<div className="flex h-full min-h-0 flex-col gap-3">
				<div className="min-h-0 flex-1 overflow-auto">
					<CvModifTabs {...tabsProps} />
				</div>
				<div className="shrink-0 flex flex-col gap-2">
					<CvSaveOrRegisterButton
						status={status}
						isSubmitting={isSubmitting}
						getValues={getValues}
					/>
					{status !== "authenticated" && (
						<div className="flex items-center gap-2 text-sm text-gray-500">
							<MdInfoOutline className="h-4 w-4 shrink-0" />
							Créer un compte pour sauver votre cv
						</div>
					)}
				</div>
			</div>
		</Sidebar>
	);
}
