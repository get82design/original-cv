import { adminRouter } from "./routers/admin.router";
import { aiRouter } from "./routers/ai.router";
import { billingRouter } from "./routers/billing.router";
import { colorRouter } from "./routers/color.router";
import { competenceBaseRouter } from "./routers/competenceBase.router";
import { cvRouter } from "./routers/cv.router";
import { cvAchievementRouter } from "./routers/cvAchievement.router";
import { cvCertificationRouter } from "./routers/cvCertification.router";
import { cvCompetenceRouter } from "./routers/cvCompetence.router";
import { cvCompetenceGroupRouter } from "./routers/cvCompetenceGroup.router";
import { cvDescriptionRouter } from "./routers/cvDescription.router";
import { cvEducationRouter } from "./routers/cvEducation.router";
import { cvExperienceRouter } from "./routers/cvExperience.router";
import { cvExpertiseRouter } from "./routers/cvExpertise.router";
import { cvFormationRouter } from "./routers/cvFormation.router";
import { cvHeaderRouter } from "./routers/cvHeader.router";
import { cvLanguageRouter } from "./routers/cvLanguage.router";
import { cvMissionExperienceRouter } from "./routers/cvMissionExperience.router";
import { cvMissionProjectRouter } from "./routers/cvMissionProject.router";
import { cvMissionVolunteeringRouter } from "./routers/cvMissionVolunteering.router";
import { cvModuleRouter } from "./routers/cvModule.router";
import { cvModuleItemRouter } from "./routers/cvModuleItem.router";
import { cvPassionRouter } from "./routers/cvPassion.router";
import { cvPhilosophyRouter } from "./routers/cvPhilosophy.router";
import { cvPrizeRouter } from "./routers/cvPrize.router";
import { cvProjectRouter } from "./routers/cvProject.router";
import { cvPublicationRouter } from "./routers/cvPublication.router";
import { cvSkillRouter } from "./routers/cvSkill.router";
import { cvSkillGroupRouter } from "./routers/cvSkillGroup.router";
import { cvSocialMediaRouter } from "./routers/cvSocialMedia.router";
import { cvStatRouter } from "./routers/cvStat.router";
import { cvStrengthRouter } from "./routers/cvStrength.router";
import { cvTagRouter } from "./routers/cvTag.router";
import { cvTagGroupRouter } from "./routers/cvTagGroup.router";
import { cvTemplateRouter } from "./routers/cvTemplate.router";
import { cvVolunteeringRouter } from "./routers/cvVolunteering.router";
import { dashboardRouter } from "./routers/dashboard.router";
import { guestRouter } from "./routers/guest.router";
import { pdfRouter } from "./routers/pdf.router";
import { profileRouter } from "./routers/profile.router";
import { profileAchievementRouter } from "./routers/profileAchievement.router";
import { profileCertificationRouter } from "./routers/profileCertification.router";
import { profileCompetenceRouter } from "./routers/profileCompetence.router";
import { profileCompetenceGroupRouter } from "./routers/profileCompetenceGroup.router";
import { profileDescriptionRouter } from "./routers/profileDescription.router";
import { profileEducationRouter } from "./routers/profileEducation.router";
import { profileExperienceRouter } from "./routers/profileExperience.router";
import { profileExpertiseRouter } from "./routers/profileExpertise.router";
import { profileFormationRouter } from "./routers/profileFormation.router";
import { profileLanguageRouter } from "./routers/profileLanguage.router";
import { profileMissionExperienceRouter } from "./routers/profileMissionExperience.router";
import { profileMissionProjectRouter } from "./routers/profileMissionProject.router";
import { profileMissionVolunteeringRouter } from "./routers/profileMissionVolunteering.router";
import { profilePassionRouter } from "./routers/profilePassion.router";
import { profilePhilosophyRouter } from "./routers/profilePhilosophy.router";
import { profilePrizeRouter } from "./routers/profilePrize.router";
import { profileProjectRouter } from "./routers/profileProject.router";
import { profilePublicationRouter } from "./routers/profilePublication.router";
import { profileSkillRouter } from "./routers/profileSkill.router";
import { profileSkillGroupRouter } from "./routers/profileSkillGroup.router";
import { profileSocialMediaRouter } from "./routers/profileSocialMedia.router";
import { profileStatRouter } from "./routers/profileStat.router";
import { profileStrengthRouter } from "./routers/profileStrength.router";
import { profileTagRouter } from "./routers/profileTag.router";
import { profileTagGroupRouter } from "./routers/profileTagGroup.router";
import { profileVolunteeringRouter } from "./routers/profileVolunteering.router";
import { romeRouter } from "./routers/rome.router";
import { skillBaseRouter } from "./routers/skillBase.router";
import { tagBaseRouter } from "./routers/tagBase.router";
import { unlockedTemplateRouter } from "./routers/unlockedTemplate.router";
import { userRouter } from "./routers/user.router";
import { withdrawalRouter } from "./routers/withdrawal.router";
import { router } from "./trpc";

export const appRouter = router({
	user: userRouter,
	pdf: pdfRouter,
	ai: aiRouter,
	rome: romeRouter,
	admin: adminRouter,
	billing: billingRouter,
	dashboard: dashboardRouter,
	guest: guestRouter,
	profile: profileRouter,
	cv: cvRouter,
	color: colorRouter,
	competenceBase: competenceBaseRouter,
	skillBase: skillBaseRouter,
	tagBase: tagBaseRouter,
	cvHeader: cvHeaderRouter,
	cvAchievement: cvAchievementRouter,
	cvCertification: cvCertificationRouter,
	cvCompetence: cvCompetenceRouter,
	cvCompetenceGroup: cvCompetenceGroupRouter,
	cvDescription: cvDescriptionRouter,
	cvEducation: cvEducationRouter,
	cvExperience: cvExperienceRouter,
	cvExpertise: cvExpertiseRouter,
	cvFormation: cvFormationRouter,
	cvLanguage: cvLanguageRouter,
	cvMissionExperience: cvMissionExperienceRouter,
	cvMissionProject: cvMissionProjectRouter,
	cvMissionVolunteering: cvMissionVolunteeringRouter,
	cvPassion: cvPassionRouter,
	cvPhilosophy: cvPhilosophyRouter,
	cvPrize: cvPrizeRouter,
	cvProject: cvProjectRouter,
	cvPublication: cvPublicationRouter,
	cvSkill: cvSkillRouter,
	cvSkillGroup: cvSkillGroupRouter,
	cvTag: cvTagRouter,
	cvTagGroup: cvTagGroupRouter,
	cvSocialMedia: cvSocialMediaRouter,
	cvStrength: cvStrengthRouter,
	cvStat: cvStatRouter,
	cvVolunteering: cvVolunteeringRouter,
	cvTemplate: cvTemplateRouter,
	cvModule: cvModuleRouter,
	cvModuleItem: cvModuleItemRouter,
	profileAchievement: profileAchievementRouter,
	profileCertification: profileCertificationRouter,
	profileCompetence: profileCompetenceRouter,
	profileCompetenceGroup: profileCompetenceGroupRouter,
	profileDescription: profileDescriptionRouter,
	profileEducation: profileEducationRouter,
	profileExperience: profileExperienceRouter,
	profileExpertise: profileExpertiseRouter,
	profileFormation: profileFormationRouter,
	profileLanguage: profileLanguageRouter,
	profileMissionExperience: profileMissionExperienceRouter,
	profileMissionProject: profileMissionProjectRouter,
	profileMissionVolunteering: profileMissionVolunteeringRouter,
	profilePassion: profilePassionRouter,
	profilePhilosophy: profilePhilosophyRouter,
	profilePrize: profilePrizeRouter,
	profileProject: profileProjectRouter,
	profilePublication: profilePublicationRouter,
	profileSkill: profileSkillRouter,
	profileSkillGroup: profileSkillGroupRouter,
	profileTag: profileTagRouter,
	profileTagGroup: profileTagGroupRouter,
	profileSocialMedia: profileSocialMediaRouter,
	profileStrength: profileStrengthRouter,
	profileStat: profileStatRouter,
	profileVolunteering: profileVolunteeringRouter,
	unlockedTemplate: unlockedTemplateRouter,
	withdrawal: withdrawalRouter,
});

export type AppRouter = typeof appRouter;
