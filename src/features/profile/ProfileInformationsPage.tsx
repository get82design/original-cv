import { trpc } from "@utils/trpc";
import Link from "next/link";
import { Button } from "primereact/button";
import { TitleAppOne } from "@/components/title/TitleAppOne";
import { CompoPage } from "./CompoPage";
import { ProfileRecoverFromCv } from "./compo/ProfileRecoverFromCv";
import { ProfileProvider } from "./contexte/ProfileContext";
import { FormProfile } from "./form/FormProfile";

/** Formulaire profil complet (vivier de données), sorti du dashboard `/profile`. */
export const ProfileInformationsPage = () => {
	const { data: cvs } = trpc.cv.allByUser.useQuery();

	return (
		<FormProfile>
			<ProfileRecoverFromCv />
			<div className="w-full p-4 md:p-8 relative" style={{ minHeight: "calc(100vh - 70px)" }}>
				<div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<TitleAppOne firstPart="MON" secondPart="PROFIL" classNameSize="text-3xl" />
					<Link href="/profile">
						<Button type="button" icon="pi pi-arrow-left" label="Tableau de bord" text />
					</Link>
				</div>
				<ProfileProvider>
					<CompoPage cvs={cvs ?? []} />
				</ProfileProvider>
			</div>
		</FormProfile>
	);
};
