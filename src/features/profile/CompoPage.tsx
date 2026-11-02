import type { AppRouter } from "@server/api/root";
import type { inferRouterOutputs } from "@trpc/server";
import { Button } from "primereact/button";
import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { ProfileAchievement } from "./compo/achievement/ProfileAchievement";
import { ProfileCertification } from "./compo/certification/ProfileCertification";
import { ProfileCompetence } from "./compo/competence/ProfileCompetence";
import { ProfileDescription } from "./compo/description/ProfileDescription";
import { ProfileEducation } from "./compo/education/ProfileEducation";
import { ProfileExperiences } from "./compo/experience/ProfileExperiences";
import { ProfileExpertise } from "./compo/expertise/ProfileExpertise";
import { ProfileFormation } from "./compo/formation/ProfileFormation";
import { ProfileLanguage } from "./compo/language/ProfileLanguage";
import { ProfileIdentite } from "./compo/ProfileIdentite";
import { ProfilePassion } from "./compo/passion/ProfilePassion";
import { ProfilePhilosophy } from "./compo/philosophy/ProfilePhilosophy";
import { ProfilePrize } from "./compo/prize/ProfilePrize";
import { ProfileProject } from "./compo/project/ProfileProject";
import { ProfilePublication } from "./compo/publication/ProfilePublication";
import { ProfileSkill } from "./compo/skill/ProfileSkill";
import { ProfileSocialMedia } from "./compo/socialMedia/ProfileSocialMedia";
import { ProfileStats } from "./compo/stat/ProfileStats";
import { ProfileStrengths } from "./compo/strength/ProfileStrengths";
import { ProfileTag } from "./compo/tag/ProfileTag";
import { ProfileVolunteering } from "./compo/volunteering/ProfileVolunteering";

type RouterOutputs = inferRouterOutputs<AppRouter>;
export type CV = NonNullable<RouterOutputs["cv"]["allByUser"]>[number];

/**
 * Ordre d'affichage sur mobile (< md) : les colonnes desktop sont aplaties (`max-md:contents`)
 * puis chaque carte prend son rang. Dès `md`, la mise en page desktop est inchangée.
 * Parcours : identité → description → parcours pro / formation → compétences → le reste.
 */
const Slot = ({ className, children }: { className: string; children: ReactNode }) => (
	<div className={className}>{children}</div>
);

export const CompoPage = ({ cvs }: { cvs: CV[] }) => {
	const { watch } = useFormContext();
	const profileId = watch("id");
	return (
		<div
			className={`w-full flex flex-wrap max-md:flex-col max-md:flex-nowrap xl:flex-nowrap gap-6 relative pb-8`}
		>
			<div className="w-full xl:w-1/2 -mt-2 flex flex-col gap-6 max-md:contents">
				<Slot className="max-md:order-1">
					<ProfileIdentite cvs={cvs} />
				</Slot>
				{profileId ? (
					<>
						<Slot className="max-md:order-3">
							<ProfileExperiences cvs={cvs} />
						</Slot>
						<Slot className="max-md:order-10">
							<ProfileStrengths cvs={cvs} />
						</Slot>
						<Slot className="max-md:order-18">
							<ProfileStats cvs={cvs} />
						</Slot>
						<Slot className="max-md:order-5">
							<ProfileFormation cvs={cvs} />
						</Slot>
						<Slot className="max-md:order-13">
							<ProfileProject cvs={cvs} />
						</Slot>
						<Slot className="max-md:order-16">
							<ProfilePublication cvs={cvs} />
						</Slot>
						<Slot className="max-md:order-14">
							<ProfileAchievement cvs={cvs} />
						</Slot>
						<Slot className="max-md:order-15">
							<ProfileVolunteering cvs={cvs} />
						</Slot>
					</>
				) : (
					<p className="text-center text-gray-500 max-md:order-2">
						Vous devez créer un profile pour remplir votre carrière professionnelle. Entrez votre
						nom et prénom et sauvegarder
					</p>
				)}
			</div>
			{profileId && (
				<div className="w-full xl:w-1/2 -mt-2 flex flex-col gap-6 max-md:contents">
					<Slot className="max-md:order-2">
						<ProfileDescription cvs={cvs} />
					</Slot>
					<Slot className="max-md:order-21">
						<ProfilePhilosophy cvs={cvs} />
					</Slot>
					<Slot className="max-md:order-4">
						<ProfileEducation cvs={cvs} />
					</Slot>
					<Slot className="max-md:order-8">
						<ProfileLanguage cvs={cvs} />
					</Slot>
					<Slot className="max-md:order-6">
						<ProfileSkill cvs={cvs} />
					</Slot>
					<Slot className="max-md:order-19">
						<ProfileTag cvs={cvs} />
					</Slot>
					<div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 max-md:contents">
						<div className="col-span-1 flex flex-col gap-6 max-md:contents">
							<Slot className="max-md:order-7">
								<ProfileCompetence cvs={cvs} />
							</Slot>
							<Slot className="max-md:order-11">
								<ProfileExpertise cvs={cvs} />
							</Slot>
							<Slot className="max-md:order-12">
								<ProfileCertification cvs={cvs} />
							</Slot>
						</div>
						<div className="col-span-1 flex flex-col gap-6 max-md:contents">
							<Slot className="max-md:order-9">
								<ProfileSocialMedia cvs={cvs} />
							</Slot>
							<Slot className="max-md:order-20">
								<ProfilePassion cvs={cvs} />
							</Slot>
							<Slot className="max-md:order-17">
								<ProfilePrize cvs={cvs} />
							</Slot>
						</div>
					</div>
				</div>
			)}
			<div className="fixed bottom-4 right-4">
				<Button label="Enregistrer" type="submit" />
			</div>
		</div>
	);
};
