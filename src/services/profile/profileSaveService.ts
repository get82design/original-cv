import { prisma } from "../../../lib/prisma";
import { RELEASE_ORDER, withUniqueOrder } from "../../utils/saveOrder";
import { normalizeTimelineStatus } from "../../utils/validateTimeline";
import { resolveCompetenceId, resolveSkillId, resolveTagId } from "../commons/catalogEntry";
import { assertOwnedItems, planCatalogLinks } from "../commons/savedItems";
import { NotFoundError } from "../errors";
import type { ProfileSaveInput } from "../schemas/profileSave.schema";
import { userService } from "../user/userService";

export class ProfileSaveService {
	async save(userId: string, input: ProfileSaveInput) {
		const user = await prisma.user.findUnique({
			where: { id: userId },
			select: { id: true },
		});

		if (!user) {
			throw new NotFoundError("User", userId);
		}

		const saved = await prisma.$transaction(async (tx) => {
			// ——— 1. Profile (upsert via userId) ———
			const profile = await tx.profile.upsert({
				where: { userId },
				create: {
					userId,
					firstName: input.firstName,
					lastName: input.lastName,
					phone: input.phone ?? null,
					location: input.location ?? null,
					email: input.email ?? null,
					photo: input.photo ?? null,
					drivingLicenses: input.drivingLicenses ?? [],
					hasVehicle: input.hasVehicle ?? false,
					birthDate: input.birthDate ?? null,
				},
				update: {
					firstName: input.firstName,
					lastName: input.lastName,
					phone: input.phone ?? null,
					location: input.location ?? null,
					email: input.email ?? null,
					photo: input.photo ?? null,
					drivingLicenses: input.drivingLicenses ?? [],
					hasVehicle: input.hasVehicle ?? false,
					birthDate: input.birthDate ?? null,
				},
			});

			// ——— 2. Description (1:1, upsert via profileId) ———
			if (input.description) {
				await tx.description.upsert({
					where: { profileId: profile.id },
					create: {
						profileId: profile.id,
						description: input.description.description,
					},
					update: {
						description: input.description.description,
					},
				});
			} else {
				await tx.description.deleteMany({ where: { profileId: profile.id } });
			}

			// ——— 3. Philosophy (1:1, upsert via profileId) ———

			if (input.philosophy) {
				await tx.philosophy.upsert({
					where: { profileId: profile.id },
					create: {
						profileId: profile.id,
						citation: input.philosophy.citation,
						author: input.philosophy.author ?? null,
					},
					update: {
						citation: input.philosophy.citation,
						author: input.philosophy.author ?? null,
					},
				});
			} else {
				await tx.philosophy.deleteMany({ where: { profileId: profile.id } });
			}

			// ——— 3. Experiences (many:1, upsert via profileId) ———
			if (input.experiences) {
				const items = input.experiences;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.experience.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.experience.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { missions: _missions, ...rest } = item.content;
					const data = {
						title: rest.title,
						company: rest.company ?? "",
						start: rest.start,
						end: rest.end ?? null,
						location: rest.location ?? null,
						description: rest.description ?? null,
						order,
					};

					let experienceId = item.id;
					if (experienceId) {
						await tx.experience.update({ where: { id: experienceId }, data });
					} else {
						const created = await tx.experience.create({
							data: { profileId: profile.id, ...data },
						});
						experienceId = created.id;
					}
					const missions = _missions ?? [];
					const keepMissionIds = missions.map((m) => m.id).filter((id): id is string => !!id);
					await tx.missionExperience.deleteMany({
						where: keepMissionIds.length
							? { experienceId, id: { notIn: keepMissionIds } }
							: { experienceId },
					});
					const owned = await tx.missionExperience.updateMany({
						where: { experienceId },
						data: RELEASE_ORDER,
					});
					assertOwnedItems(keepMissionIds, owned.count);
					for (const { item: m, order: mOrder } of withUniqueOrder(missions, 0)) {
						const text = m.content.content;
						if (m.id) {
							await tx.missionExperience.update({
								where: { id: m.id },
								data: { content: text, order: mOrder },
							});
						} else {
							await tx.missionExperience.create({
								data: { experienceId, content: text, order: mOrder },
							});
						}
					}
				}
			}

			// ——— 4. Strengths (many:1, upsert via profileId) ———
			if (input.strengths) {
				const items = input.strengths;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.strength.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.strength.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { description: _description, ...rest } = item.content;
					const data = {
						icon: rest.icon ?? "",
						title: rest.title,
						description: _description ?? null,
						order,
					};
					if (item.id) {
						await tx.strength.update({ where: { id: item.id }, data });
					} else {
						await tx.strength.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 4b. Stats (many:1, upsert via profileId) ———
			if (input.stats) {
				const items = input.stats;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.stat.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.stat.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const data = {
						label: item.content.label,
						value: item.content.value,
						order,
					};
					if (item.id) {
						await tx.stat.update({ where: { id: item.id }, data });
					} else {
						await tx.stat.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 5. Projects (many:1, upsert via profileId) ———
			if (input.projects) {
				const items = input.projects;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.project.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.project.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { missions: _missions, ...rest } = item.content;
					const data = {
						title: rest.title,
						start: rest.start,
						end: rest.end ?? null,
						location: rest.location ?? null,
						description: rest.description ?? null,
						result: rest.result ?? null,
						technology: rest.technology ?? null,
						status: normalizeTimelineStatus(rest.end, rest.status),
						order,
					};

					let projectId = item.id;
					if (projectId) {
						await tx.project.update({ where: { id: projectId }, data });
					} else {
						const created = await tx.project.create({
							data: { profileId: profile.id, ...data },
						});
						projectId = created.id;
					}
					const missions = _missions ?? [];
					const keepMissionIds = missions.map((m) => m.id).filter((id): id is string => !!id);
					await tx.missionProject.deleteMany({
						where: keepMissionIds.length
							? { projectId, id: { notIn: keepMissionIds } }
							: { projectId },
					});
					const owned = await tx.missionProject.updateMany({
						where: { projectId },
						data: RELEASE_ORDER,
					});
					assertOwnedItems(keepMissionIds, owned.count);
					for (const { item: m, order: mOrder } of withUniqueOrder(missions, 0)) {
						const text = m.content.content;
						if (m.id) {
							await tx.missionProject.update({
								where: { id: m.id },
								data: { content: text, order: mOrder },
							});
						} else {
							await tx.missionProject.create({
								data: { projectId, content: text, order: mOrder },
							});
						}
					}
				}
			}

			// ——— 6. Achievements (many:1, upsert via profileId) ———
			if (input.achievements) {
				const items = input.achievements;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.achievement.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.achievement.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { description: _description, ...rest } = item.content;
					const data = {
						title: rest.title,
						description: _description ?? null,
						technology: rest.technology ?? null,
						year: rest.year ?? null,
						order,
					};
					if (item.id) {
						await tx.achievement.update({ where: { id: item.id }, data });
					} else {
						await tx.achievement.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 7. Publications (many:1, upsert via profileId) ———
			if (input.publications) {
				const items = input.publications;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.publication.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.publication.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { description: _description, ...rest } = item.content;
					const data = {
						title: rest.title,
						description: _description ?? null,
						start: rest.start,
						end: rest.end ?? null,
						url: rest.url ?? null,
						journalName: rest.journalName ?? null,
						order,
					};
					if (item.id) {
						await tx.publication.update({ where: { id: item.id }, data });
					} else {
						await tx.publication.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 8. Volunteering (many:1, upsert via profileId) ———
			if (input.volunteerings) {
				const items = input.volunteerings;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.volunteering.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.volunteering.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { description: _description, ...rest } = item.content;
					const data = {
						title: rest.title,
						organisation: rest.organisation ?? "",
						location: rest.location ?? null,
						description: _description ?? null,
						start: rest.start,
						end: rest.end ?? null,
						order,
					};
					let volunteeringId = item.id;
					if (volunteeringId) {
						await tx.volunteering.update({
							where: { id: volunteeringId },
							data,
						});
					} else {
						const created = await tx.volunteering.create({
							data: { profileId: profile.id, ...data },
						});
						volunteeringId = created.id;
					}
					const missions = rest.missions ?? [];
					const keepMissionIds = missions.map((m) => m.id).filter((id): id is string => !!id);
					await tx.missionVolunteering.deleteMany({
						where: keepMissionIds.length
							? { volunteeringId, id: { notIn: keepMissionIds } }
							: { volunteeringId },
					});
					const owned = await tx.missionVolunteering.updateMany({
						where: { volunteeringId },
						data: RELEASE_ORDER,
					});
					assertOwnedItems(keepMissionIds, owned.count);
					for (const { item: m, order: mOrder } of withUniqueOrder(missions, 0)) {
						const text = m.content.content;
						if (m.id) {
							await tx.missionVolunteering.update({
								where: { id: m.id },
								data: { content: text, order: mOrder },
							});
						} else {
							await tx.missionVolunteering.create({
								data: { volunteeringId, content: text, order: mOrder },
							});
						}
					}
				}
			}

			// ——— 9. Educations (many:1, upsert via profileId) ———
			if (input.educations) {
				const items = input.educations;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.education.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.education.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { ...rest } = item.content;
					const data = {
						title: rest.title ?? "",
						school: rest.school ?? "",
						degree: rest.degree ?? "",
						start: rest.start,
						end: rest.end ?? null,
						city: rest.city ?? null,
						obtained: normalizeTimelineStatus(rest.end, rest.obtained),
						order,
					};
					if (item.id) {
						await tx.education.update({ where: { id: item.id }, data });
					} else {
						await tx.education.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 10. Languages (many:1, upsert via profileId) ———
			if (input.languages) {
				const items = input.languages;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.language.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.language.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { ...rest } = item.content;
					const data = {
						name: rest.name ?? "",
						level: rest.level ?? "Débutant",
						order,
					};
					if (item.id) {
						await tx.language.update({ where: { id: item.id }, data });
					} else {
						await tx.language.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 11. Expertises (many:1, upsert via profileId) ———
			if (input.expertises) {
				const items = input.expertises;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.expertise.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.expertise.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { ...rest } = item.content;
					const data = {
						title: rest.title ?? "",
						level: rest.level ?? "Débutant",
						order,
					};
					if (item.id) {
						await tx.expertise.update({ where: { id: item.id }, data });
					} else {
						await tx.expertise.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 12. Certifications (many:1, upsert via profileId) ———
			if (input.certifications) {
				const items = input.certifications;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.certification.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.certification.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { ...rest } = item.content;
					const data = {
						title: rest.title ?? "",
						organismeCertification: rest.organismeCertification ?? "",
						order,
					};
					if (item.id) {
						await tx.certification.update({ where: { id: item.id }, data });
					} else {
						await tx.certification.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 13. Formations (many:1, upsert via profileId) ———
			if (input.formations) {
				const items = input.formations;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.formation.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.formation.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { ...rest } = item.content;
					const data = {
						title: rest.title ?? "",
						organismeFormation: rest.organismeFormation ?? "",
						start: rest.start,
						end: rest.end ?? null,
						status: normalizeTimelineStatus(rest.end, rest.status),
						order,
					};
					if (item.id) {
						await tx.formation.update({ where: { id: item.id }, data });
					} else {
						await tx.formation.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 14. Passions (many:1, upsert via profileId) ———
			if (input.passions) {
				const items = input.passions;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.passion.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.passion.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { ...rest } = item.content;
					const data = {
						title: rest.title ?? "",
						icon: rest.icon ?? "",
						order,
					};
					if (item.id) {
						await tx.passion.update({ where: { id: item.id }, data });
					} else {
						await tx.passion.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 15. Prizes (many:1, upsert via profileId) ———

			if (input.prizes) {
				const items = input.prizes;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.prize.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.prize.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { ...rest } = item.content;
					const data = {
						title: rest.title ?? "",
						icon: rest.icon ?? "",
						domaine: rest.domaine ?? "",
						order,
					};
					if (item.id) {
						await tx.prize.update({ where: { id: item.id }, data });
					} else {
						await tx.prize.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 16. Skills (many:1, upsert via profileId) ———
			if (input.skillGroups) {
				const items = input.skillGroups;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.profileSkillGroup.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.profileSkillGroup.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { skills: _skills, ...rest } = item.content;
					const data = {
						title: rest.title?.trim() ? rest.title.trim() : null,
						order,
					};
					let groupId = item.id;
					if (groupId) {
						await tx.profileSkillGroup.update({ where: { id: groupId }, data });
					} else {
						const created = await tx.profileSkillGroup.create({
							data: { profileId: profile.id, ...data },
						});
						groupId = created.id;
					}
					const skillRows = await tx.profileSkill.findMany({ where: { groupId } });
					const skillsResolved = [];
					for (const link of (_skills ?? []).filter((s) => s.content.name.trim().length > 0)) {
						const { name, skillId: id } = link.content;
						skillsResolved.push({ ...link, catalogId: await resolveSkillId(tx, { name, id }) });
					}
					const skillsToSave = planCatalogLinks(
						skillsResolved,
						skillRows.map((row) => ({ id: row.id, catalogId: row.skillId })),
					);
					const keepSkillIds = skillsToSave.map((s) => s.id).filter((id): id is string => !!id);
					await tx.profileSkill.deleteMany({
						where: keepSkillIds.length ? { groupId, id: { notIn: keepSkillIds } } : { groupId },
					});
					await tx.profileSkill.updateMany({ where: { groupId }, data: RELEASE_ORDER });
					for (const { item: s, order: sOrder } of withUniqueOrder(skillsToSave, 0)) {
						const skillData = {
							skillId: s.catalogId,
							level: s.content.level ?? "Débutant",
							order: sOrder,
						};
						if (s.id) {
							await tx.profileSkill.update({
								where: { id: s.id },
								data: skillData,
							});
						} else {
							await tx.profileSkill.create({
								data: { groupId, ...skillData },
							});
						}
					}
				}
			}

			// ——— 17. SocialMedias (many:1, upsert via profileId) ———
			if (input.socialMedias) {
				const items = input.socialMedias;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.socialMedia.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.socialMedia.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { ...rest } = item.content;
					const data = {
						username: rest.username ?? "",
						icon: rest.icon ?? "",
						socialNetwork: rest.socialNetwork ?? "",
						order,
					};
					if (item.id) {
						await tx.socialMedia.update({ where: { id: item.id }, data });
					} else {
						await tx.socialMedia.create({
							data: { profileId: profile.id, ...data },
						});
					}
				}
			}

			// ——— 18. Competences (many:1, upsert via profileId) ———
			if (input.competenceGroups) {
				const items = input.competenceGroups;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.profileCompetenceGroup.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.profileCompetenceGroup.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { competences: _competences, ...rest } = item.content;
					const data = {
						title: rest.title?.trim() ? rest.title.trim() : null,
						order,
					};
					let groupId = item.id;
					if (groupId) {
						await tx.profileCompetenceGroup.update({
							where: { id: groupId },
							data,
						});
					} else {
						const created = await tx.profileCompetenceGroup.create({
							data: { profileId: profile.id, ...data },
						});
						groupId = created.id;
					}
					const competenceRows = await tx.profileCompetence.findMany({ where: { groupId } });
					const competencesResolved = [];
					for (const link of (_competences ?? []).filter((s) => s.content.name.trim().length > 0)) {
						const { name, competenceId: id } = link.content;
						competencesResolved.push({
							...link,
							catalogId: await resolveCompetenceId(tx, { name, id }),
						});
					}
					const competencesToSave = planCatalogLinks(
						competencesResolved,
						competenceRows.map((row) => ({ id: row.id, catalogId: row.competenceId })),
					);
					const keepCompetenceIds = competencesToSave
						.map((s) => s.id)
						.filter((id): id is string => !!id);
					await tx.profileCompetence.deleteMany({
						where: keepCompetenceIds.length
							? { groupId, id: { notIn: keepCompetenceIds } }
							: { groupId },
					});
					await tx.profileCompetence.updateMany({
						where: { groupId },
						data: RELEASE_ORDER,
					});
					for (const { item: s, order: sOrder } of withUniqueOrder(competencesToSave, 0)) {
						const competenceData = {
							competenceId: s.catalogId,
							order: sOrder,
						};
						if (s.id) {
							await tx.profileCompetence.update({
								where: { id: s.id },
								data: competenceData,
							});
						} else {
							await tx.profileCompetence.create({
								data: { groupId, ...competenceData },
							});
						}
					}
				}
			}

			// ——— 19. Tags (many:1, upsert via profileId) ———
			if (input.tagGroups) {
				const items = input.tagGroups;
				const keepIds = items.map((i) => i.id).filter((id): id is string => !!id);
				await tx.profileTagGroup.deleteMany({
					where: keepIds.length
						? { profileId: profile.id, id: { notIn: keepIds } }
						: { profileId: profile.id },
				});
				const owned = await tx.profileTagGroup.updateMany({
					where: { profileId: profile.id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 0)) {
					const { tags: _tags, ...rest } = item.content;
					const data = {
						title: rest.title?.trim() ? rest.title.trim() : null,
						order,
					};
					let groupId = item.id;
					if (groupId) {
						await tx.profileTagGroup.update({ where: { id: groupId }, data });
					} else {
						const created = await tx.profileTagGroup.create({
							data: { profileId: profile.id, ...data },
						});
						groupId = created.id;
					}
					const tagRows = await tx.profileTag.findMany({ where: { groupId } });
					const tagsResolved = [];
					for (const link of (_tags ?? []).filter((s) => s.content.name.trim().length > 0)) {
						const { name, tagId: id } = link.content;
						tagsResolved.push({ ...link, catalogId: await resolveTagId(tx, { name, id }) });
					}
					const tagsToSave = planCatalogLinks(
						tagsResolved,
						tagRows.map((row) => ({ id: row.id, catalogId: row.tagId })),
					);
					const keepTagIds = tagsToSave.map((s) => s.id).filter((id): id is string => !!id);
					await tx.profileTag.deleteMany({
						where: keepTagIds.length ? { groupId, id: { notIn: keepTagIds } } : { groupId },
					});
					await tx.profileTag.updateMany({ where: { groupId }, data: RELEASE_ORDER });
					for (const { item: s, order: sOrder } of withUniqueOrder(tagsToSave, 0)) {
						const tagData = {
							tagId: s.catalogId,
							order: sOrder,
						};
						if (s.id) {
							await tx.profileTag.update({
								where: { id: s.id },
								data: tagData,
							});
						} else {
							await tx.profileTag.create({
								data: { groupId, ...tagData },
							});
						}
					}
				}
			}

			// ——— return profile + description (pour reset du form) ———
			return tx.profile.findUnique({
				where: { id: profile.id },
				include: {
					description: true,
					philosophy: true,
					experiences: {
						include: { missions: true },
						orderBy: { order: "asc" },
					},
					strengths: true,
					stats: true,
					projects: {
						include: { missions: true },
						orderBy: { order: "asc" },
					},
					achievements: true,
					publications: true,
					volunteerings: {
						include: { missions: true },
						orderBy: { order: "asc" },
					},
					educations: true,
					skills: {
						include: {
							skills: {
								include: { skill: true },
								orderBy: { order: "asc" },
							},
						},
						orderBy: { order: "asc" },
					},
					languages: true,
					tags: {
						include: {
							tags: {
								include: { tag: true },
								orderBy: { order: "asc" },
							},
						},
						orderBy: { order: "asc" },
					},
					competences: {
						include: {
							competences: {
								include: { competence: true },
								orderBy: { order: "asc" },
							},
						},
						orderBy: { order: "asc" },
					},
					socialMedias: true,
					expertises: true,
					certifications: true,
					formations: true,
					passions: true,
					prizes: true,
				},
			});
		});

		await userService.grantMilestoneGift(userId, "PROFILE_CREATED");
		return saved;
	}
}

export const profileSaveService = new ProfileSaveService();
