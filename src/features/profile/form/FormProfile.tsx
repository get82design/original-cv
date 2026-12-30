import { zodResolver } from "@hookform/resolvers/zod";
import { trpc } from "@utils/trpc";
import type { ListItem } from "@utils/type";
import { Toast } from "primereact/toast";
import { type PropsWithChildren, useEffect, useRef } from "react";
import { type FieldErrors, FormProvider, type Resolver, useForm } from "react-hook-form";
import type {
	AchievementInput,
	CertificationInput,
	CompetenceGroupInput,
	EducationInput,
	ExperienceInput,
	ExpertiseInput,
	FormationInput,
	LanguageInput,
	PassionInput,
	PrizeInput,
	ProfileSaveInput,
	ProjectInput,
	PublicationInput,
	SkillGroupInput,
	SkillInput,
	SocialMediaInput,
	StatInput,
	StrengthInput,
	TagGroupInput,
	VolunteeringInput,
} from "@/services/schemas/profileSave.schema";
import {
	isBlankAchievement,
	isBlankCertification,
	isBlankCompetenceGroup,
	isBlankEducation,
	isBlankExperience,
	isBlankExpertise,
	isBlankFormation,
	isBlankLanguage,
	isBlankPassion,
	isBlankPrize,
	isBlankProject,
	isBlankPublication,
	isBlankSkill,
	isBlankSkillGroup,
	isBlankSocialMedia,
	isBlankStat,
	isBlankStrength,
	isBlankTagGroup,
	isBlankVolunteering,
} from "@/utils/isBankSection";
import { mapProfileToSaveInput } from "../mapProfileToSaveInput";
import { profileErrorMessage } from "./profileErrorMessage";
import { validationSchema } from "./validation-schema";

export const FormProfile = ({ children }: PropsWithChildren) => {
	const toast = useRef<Toast>(null);
	const { data: myProfile } = trpc.profile.completeMe.useQuery();
	// const {mutate: createProfile} = trpc.profile.create.useMutation()
	// const {mutate: updateProfile} = trpc.profile.update.useMutation()
	const utils = trpc.useUtils();
	const { mutate: saveProfile } = trpc.profile.save.useMutation();

	// const methods = useForm<Profile>({
	const methods = useForm<ProfileSaveInput & { id?: string }>({
		// Cast : l'input Zod a drivingLicenses/hasVehicle optionnels (.default), le formulaire les exige
		resolver: zodResolver(validationSchema) as unknown as Resolver<
			ProfileSaveInput & { id?: string }
		>,
		shouldFocusError: false, //! Régler l'erreur quand shouldFocus est à true
		mode: "onSubmit",
		// defaultValues: profileDefaultValue,
	});

	// biome-ignore lint/correctness/useExhaustiveDependencies: reset uniquement à l'ouverture du composant
	useEffect(() => {
		if (myProfile) reset(mapProfileToSaveInput(myProfile));
	}, [myProfile]);

	const {
		handleSubmit,
		// formState: { errors },
		reset,
	} = methods;

	const onSubmit = (data: ProfileSaveInput & { id?: string; userId?: string }) => {
		const { id: _id, userId: _userId, ...rest } = data;
		// description vide → ne pas envoyer (sinon .min(1) casse)

		const description = rest.description?.description?.trim()
			? {
					id: rest.description.id,
					description: rest.description.description.trim(),
				}
			: undefined;
		const philosophy = rest.philosophy?.citation?.trim()
			? {
					id: rest.philosophy.id,
					citation: rest.philosophy.citation.trim(),
					author: rest.philosophy.author,
				}
			: undefined;

		// inputs vides "" → null (sinon email échoue)
		const payload: ProfileSaveInput = {
			firstName: rest.firstName,
			lastName: rest.lastName,
			phone: rest.phone || null,
			location: rest.location || null,
			email: rest.email || null,
			photo: rest.photo || null,
			drivingLicenses: rest.drivingLicenses ?? [],
			hasVehicle: rest.hasVehicle ?? false,
			birthDate: rest.birthDate || null,
			description,
			philosophy,
			experiences: (rest.experiences ?? [])
				.filter((e) => !isBlankExperience(e as ListItem<ExperienceInput>))
				.map((e) => ({
					...e,
					content: {
						...e.content,
						missions: (e.content.missions ?? []).filter((m) => m.content.content.trim()),
					},
				})),
			achievements: (rest.achievements ?? [])
				.filter((a) => !isBlankAchievement(a as ListItem<AchievementInput>))
				.map((a) => ({
					...a,
					content: {
						...a.content,
					},
				})),
			strengths: (rest.strengths ?? [])
				.filter((s) => !isBlankStrength(s as ListItem<StrengthInput>))
				.map((s) => ({
					...s,
					content: {
						...s.content,
					},
				})),
			stats: (rest.stats ?? [])
				.filter((s) => !isBlankStat(s as ListItem<StatInput>))
				.map((s) => ({
					...s,
					content: {
						...s.content,
					},
				})),
			projects: (rest.projects ?? [])
				.filter((p) => !isBlankProject(p as ListItem<ProjectInput>))
				.map((p) => ({
					...p,
					content: {
						...p.content,
					},
				})),
			publications: (rest.publications ?? [])
				.filter((p) => !isBlankPublication(p as ListItem<PublicationInput>))
				.map((p) => ({
					...p,
					content: {
						...p.content,
					},
				})),
			skillGroups: (rest.skillGroups ?? [])
				.filter((g) => !isBlankSkillGroup(g as ListItem<SkillGroupInput>))
				.map((g) => ({
					...g,
					content: {
						...g.content,
						skills: (g.content.skills ?? []).filter(
							(s) => !isBlankSkill(s as ListItem<SkillInput>),
						),
					},
				})),
			competenceGroups: (rest.competenceGroups ?? [])
				.filter((g) => !isBlankCompetenceGroup(g as ListItem<CompetenceGroupInput>))
				.map((g) => ({
					...g,
					content: {
						...g.content,
					},
				})),
			tagGroups: (rest.tagGroups ?? [])
				.filter((g) => !isBlankTagGroup(g as ListItem<TagGroupInput>))
				.map((g) => ({
					...g,
					content: {
						...g.content,
					},
				})),
			passions: (rest.passions ?? [])
				.filter((p) => !isBlankPassion(p as ListItem<PassionInput>))
				.map((p) => ({
					...p,
					content: {
						...p.content,
					},
				})),
			prizes: (rest.prizes ?? [])
				.filter((p) => !isBlankPrize(p as ListItem<PrizeInput>))
				.map((p) => ({
					...p,
					content: {
						...p.content,
					},
				})),
			certifications: (rest.certifications ?? [])
				.filter((c) => !isBlankCertification(c as ListItem<CertificationInput>))
				.map((c) => ({
					...c,
					content: {
						...c.content,
					},
				})),
			formations: (rest.formations ?? [])
				.filter((f) => !isBlankFormation(f as ListItem<FormationInput>))
				.map((f) => ({
					...f,
					content: {
						...f.content,
					},
				})),
			socialMedias: (rest.socialMedias ?? [])
				.filter((s) => !isBlankSocialMedia(s as ListItem<SocialMediaInput>))
				.map((s) => ({
					...s,
					content: {
						...s.content,
					},
				})),
			expertises: (rest.expertises ?? [])
				.filter((e) => !isBlankExpertise(e as ListItem<ExpertiseInput>))
				.map((e) => ({
					...e,
					content: {
						...e.content,
					},
				})),
			volunteerings: (rest.volunteerings ?? [])
				.filter((v) => !isBlankVolunteering(v as ListItem<VolunteeringInput>))
				.map((v) => ({
					...v,
					content: {
						...v.content,
					},
				})),
			educations: (rest.educations ?? [])
				.filter((e) => !isBlankEducation(e as ListItem<EducationInput>))
				.map((e) => ({
					...e,
					content: {
						...e.content,
					},
				})),
			languages: (rest.languages ?? [])
				.filter((l) => !isBlankLanguage(l as ListItem<LanguageInput>))
				.map((l) => ({
					...l,
					content: {
						...l.content,
					},
				})),
		};

		saveProfile(payload, {
			onSuccess: (saved) => {
				if (saved) reset(mapProfileToSaveInput(saved));
				void utils.profile.avatar.invalidate();
				// Le premier enregistrement offre un Mini
				void utils.user.getDownloadStatus.invalidate();
				toast.current?.show({
					severity: "success",
					summary: "Succès",
					detail: "Profil enregistré",
				});
			},
			onError: (error) => {
				toast.current?.show({
					severity: "error",
					summary: "Erreur",
					detail: error.message,
				});
			},
		});
	};

	const onInvalid = (errors: FieldErrors<ProfileSaveInput>) => {
		toast.current?.show({
			severity: "error",
			summary: "Profil non enregistré",
			detail: profileErrorMessage(errors),
			life: 6000,
		});
	};

	return (
		<FormProvider {...methods}>
			<form onSubmit={handleSubmit(onSubmit, onInvalid)}>
				<Toast ref={toast} />
				{children}
			</form>
		</FormProvider>
	);
};
