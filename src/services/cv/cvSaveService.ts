// src/services/cv/cvSaveService.ts
import { prisma } from "../../../lib/prisma";
import { compactActiveOrders } from "../../utils/moduleOrder";
import { RELEASE_ORDER, withUniqueOrder } from "../../utils/saveOrder";
import { normalizeTimelineStatus, validateTimeline } from "../../utils/validateTimeline";
import { resolveCompetenceId, resolveSkillId, resolveTagId } from "../commons/catalogEntry";
import { assertOwnedItems, planCatalogLinks } from "../commons/savedItems";
import { templateAccessService } from "../commons/templateAccessService";
import { ForbiddenError, NotFoundError, ValidationError } from "../errors";
import type { CvSaveInput } from "../schemas/cvSave.schema";
import type { TemplateModule } from "../schemas/cvTemplate.schema";
import { userService } from "../user/userService";
import { cvService } from "./cvService";
import { extractPrimaryColorName } from "./extractPrimaryColorName";

export class CvSaveService {
	async save(userId: string, input: CvSaveInput) {
		// Options premium : contrôlées sur le layout envoyé, ou sur celui déjà stocké si le client
		// ne le renvoie pas (changement de template sans layoutGeneral).
		let layoutToCheck: unknown = input.layoutGeneral;
		if (layoutToCheck === undefined && input.cvId) {
			const stored = await prisma.cV.findFirst({
				where: { id: input.cvId, userId },
				select: { layoutGeneral: true },
			});
			layoutToCheck = stored?.layoutGeneral;
		}
		await templateAccessService.assertLayoutAllowed(input.templateId, layoutToCheck);

		const cvId = await prisma.$transaction(async (tx) => {
			// ——— 1. CV ———
			let id = input.cvId;
			const primaryColorName =
				input.layoutGeneral !== undefined
					? extractPrimaryColorName(input.layoutGeneral)
					: undefined;

			if (id) {
				const cv = await tx.cV.findUnique({ where: { id } });
				if (!cv) throw new NotFoundError("CV", id);
				if (cv.userId !== userId) {
					throw new ForbiddenError("FORBIDDEN", "Not your CV");
				}

				await tx.cV.update({
					where: { id },
					data: {
						title: input.title,
						photo: input.photo ?? null,
						templateId: input.templateId,
						...(input.layoutGeneral !== undefined
							? {
									layoutGeneral: input.layoutGeneral,
									primaryColorName: primaryColorName ?? null,
								}
							: {}),
					},
				});
			} else {
				const can = await userService.canCreateCv(userId);
				if (!can) {
					throw new ValidationError("Limite de CV atteinte");
				}

				const created = await tx.cV.create({
					data: {
						userId,
						templateId: input.templateId,
						title: input.title,
						photo: input.photo ?? null,
						...(input.layoutGeneral !== undefined
							? {
									layoutGeneral: input.layoutGeneral,
									primaryColorName: primaryColorName ?? null,
								}
							: {}),
					},
				});
				id = created.id;
			}

			const { datas, modules } = input;

			// ——— 2. Header ———
			if (datas.header) {
				const { id: _headerId, ...headerData } = datas.header;
				const headerUpdate = {
					...(headerData.title !== undefined ? { title: headerData.title } : {}),
					...(headerData.subtitle !== undefined ? { subtitle: headerData.subtitle } : {}),
					...(headerData.phone !== undefined ? { phone: headerData.phone } : {}),
					...(headerData.email !== undefined ? { email: headerData.email } : {}),
					...(headerData.location !== undefined ? { location: headerData.location } : {}),
					...(headerData.portfolio !== undefined ? { portfolio: headerData.portfolio } : {}),
					...(headerData.nom !== undefined ? { nom: headerData.nom } : {}),
					...(headerData.prenom !== undefined ? { prenom: headerData.prenom } : {}),
					...(headerData.settings != null ? { settings: headerData.settings } : {}),
					...(headerData.drivingLicenses !== undefined
						? { drivingLicenses: headerData.drivingLicenses }
						: {}),
					...(headerData.hasVehicle !== undefined ? { hasVehicle: headerData.hasVehicle } : {}),
					...(headerData.birthDate !== undefined ? { birthDate: headerData.birthDate } : {}),
					...(headerData.birthDateDisplay !== undefined
						? { birthDateDisplay: headerData.birthDateDisplay }
						: {}),
				};
				if (headerData.title === undefined) {
					throw new ValidationError("Header title is required to create or upsert a CV header.");
				}
				await tx.cvHeader.upsert({
					where: { cvId: id },
					create: {
						cvId: id,
						title: headerData.title,
						...(headerData.subtitle !== undefined ? { subtitle: headerData.subtitle } : {}),
						...(headerData.phone !== undefined ? { phone: headerData.phone } : {}),
						...(headerData.email !== undefined ? { email: headerData.email } : {}),
						...(headerData.location !== undefined ? { location: headerData.location } : {}),
						...(headerData.portfolio !== undefined ? { portfolio: headerData.portfolio } : {}),
						...(headerData.nom !== undefined ? { nom: headerData.nom } : {}),
						...(headerData.prenom !== undefined ? { prenom: headerData.prenom } : {}),
						...(headerData.settings != null ? { settings: headerData.settings } : {}),
						drivingLicenses: headerData.drivingLicenses ?? [],
						hasVehicle: headerData.hasVehicle ?? false,
						birthDate: headerData.birthDate ?? null,
						birthDateDisplay: headerData.birthDateDisplay ?? "none",
					},
					update: headerUpdate,
				});
			}

			// ——— 3. Description ———
			if (datas.description) {
				const description = datas.description.content.description;
				await tx.cvDescription.upsert({
					where: { cvId: id },
					create: { cvId: id, description },
					update: { description },
				});
			}

			// ——— 4. Experiences (replace) ———
			if (datas.experience) {
				const items = datas.experience.content;
				const itemsToSave = items.filter(
					(i) =>
						(i.content.title ?? "").trim().length > 0 ||
						(i.content.company ?? "").trim().length > 0,
				);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((experienceId): experienceId is string => !!experienceId);

				if (keepIds.length === 0) {
					await tx.cvExperience.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvExperience.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvExperience.updateMany({
					where: { cvId: id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { missions, settings, ...rest } = item.content;

					let experienceId = item.id;

					validateTimeline(rest.start, rest.end);

					const experienceData = {
						title: rest.title,
						company: rest.company,
						start: rest.start,
						end: rest.end ?? null,
						description: rest.description ?? null,
						location: rest.location ?? null,
						order,
						settings: settings ?? {},
					};

					if (experienceId) {
						await tx.cvExperience.update({
							where: { id: experienceId },
							data: experienceData,
						});
					} else {
						const created = await tx.cvExperience.create({
							data: {
								cvId: id,
								...experienceData,
							},
						});
						experienceId = created.id;
					}

					// missions replace
					const missionKeepIds = missions
						.map((m) => m.id)
						.filter((missionId): missionId is string => !!missionId);

					if (missionKeepIds.length === 0) {
						await tx.cvMissionExperience.deleteMany({
							where: { cvExperienceId: experienceId },
						});
					} else {
						await tx.cvMissionExperience.deleteMany({
							where: {
								cvExperienceId: experienceId,
								id: { notIn: missionKeepIds },
							},
						});
					}

					const owned = await tx.cvMissionExperience.updateMany({
						where: { cvExperienceId: experienceId },
						data: RELEASE_ORDER,
					});
					assertOwnedItems(missionKeepIds, owned.count);
					for (const { item: m, order: mOrder } of withUniqueOrder(missions, 1)) {
						const text = m.content.content;

						if (m.id) {
							await tx.cvMissionExperience.update({
								where: { id: m.id },
								data: { content: text, order: mOrder },
							});
						} else {
							await tx.cvMissionExperience.create({
								data: {
									cvExperienceId: experienceId,
									content: text,
									order: mOrder,
								},
							});
						}
					}
				}
			}

			// ——— 5. Projects (replace) ———
			if (datas.project) {
				const items = datas.project.content;
				const itemsToSave = items.filter((i) => (i.content.title ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((projectId): projectId is string => !!projectId);

				if (keepIds.length === 0) {
					await tx.cvProject.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvProject.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvProject.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { missions, settings, ...rest } = item.content;

					let projectId = item.id;

					const status = normalizeTimelineStatus(rest.end, rest.status);
					validateTimeline(rest.start, rest.end, status);

					const projectData = {
						title: rest.title,
						start: rest.start,
						end: rest.end ?? null,
						description: rest.description ?? null,
						result: rest.result ?? null,
						location: rest.location ?? null,
						technology: rest.technology ?? null,
						status,
						order,
						settings: settings ?? {},
					};

					if (projectId) {
						await tx.cvProject.update({
							where: { id: projectId },
							data: projectData,
						});
					} else {
						const created = await tx.cvProject.create({
							data: {
								cvId: id,
								...projectData,
							},
						});
						projectId = created.id;
					}

					// missions replace
					const missionKeepIds = missions
						.map((m) => m.id)
						.filter((missionId): missionId is string => !!missionId);

					if (missionKeepIds.length === 0) {
						await tx.cvMissionProject.deleteMany({
							where: { cvProjectId: projectId },
						});
					} else {
						await tx.cvMissionProject.deleteMany({
							where: {
								cvProjectId: projectId,
								id: { notIn: missionKeepIds },
							},
						});
					}

					const owned = await tx.cvMissionProject.updateMany({
						where: { cvProjectId: projectId },
						data: RELEASE_ORDER,
					});
					assertOwnedItems(missionKeepIds, owned.count);
					for (const { item: m, order: mOrder } of withUniqueOrder(missions, 1)) {
						const text = m.content.content;

						if (m.id) {
							await tx.cvMissionProject.update({
								where: { id: m.id },
								data: { content: text, order: mOrder },
							});
						} else {
							await tx.cvMissionProject.create({
								data: {
									cvProjectId: projectId,
									content: text,
									order: mOrder,
								},
							});
						}
					}
				}
			}

			// ——— 6. Volunteering (replace) ———
			if (datas.volunteering) {
				const items = datas.volunteering.content;
				const itemsToSave = items.filter(
					(i) =>
						(i.content.title ?? "").trim().length > 0 ||
						(i.content.organisation ?? "").trim().length > 0,
				);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((volunteeringId): volunteeringId is string => !!volunteeringId);

				if (keepIds.length === 0) {
					await tx.cvVolunteering.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvVolunteering.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvVolunteering.updateMany({
					where: { cvId: id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { missions, settings, ...rest } = item.content;

					let volunteeringId = item.id;

					validateTimeline(rest.start, rest.end);

					const volunteeringData = {
						title: rest.title,
						start: rest.start,
						end: rest.end ?? null,
						organisation: rest.organisation,
						description: rest.description ?? null,
						location: rest.location ?? null,
						order,
						settings: settings ?? {},
					};

					if (volunteeringId) {
						await tx.cvVolunteering.update({
							where: { id: volunteeringId },
							data: volunteeringData,
						});
					} else {
						const created = await tx.cvVolunteering.create({
							data: {
								cvId: id,
								...volunteeringData,
							},
						});
						volunteeringId = created.id;
					}

					// missions replace
					const missionKeepIds = missions
						.map((m) => m.id)
						.filter((missionId): missionId is string => !!missionId);

					if (missionKeepIds.length === 0) {
						await tx.cvMissionVolunteering.deleteMany({
							where: { cvVolunteeringId: volunteeringId },
						});
					} else {
						await tx.cvMissionVolunteering.deleteMany({
							where: {
								cvVolunteeringId: volunteeringId,
								id: { notIn: missionKeepIds },
							},
						});
					}

					const owned = await tx.cvMissionVolunteering.updateMany({
						where: { cvVolunteeringId: volunteeringId },
						data: RELEASE_ORDER,
					});
					assertOwnedItems(missionKeepIds, owned.count);
					for (const { item: m, order: mOrder } of withUniqueOrder(missions, 1)) {
						const text = m.content.content;

						if (m.id) {
							await tx.cvMissionVolunteering.update({
								where: { id: m.id },
								data: { content: text, order: mOrder },
							});
						} else {
							await tx.cvMissionVolunteering.create({
								data: {
									cvVolunteeringId: volunteeringId,
									content: text,
									order: mOrder,
								},
							});
						}
					}
				}
			}

			// ——— 7. Formations (replace) ———
			if (datas.formation) {
				const items = datas.formation.content;
				const itemsToSave = items.filter((i) => (i.content.title ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((formationId): formationId is string => !!formationId);

				if (keepIds.length === 0) {
					await tx.cvFormation.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvFormation.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvFormation.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let formationId = item.id;

					const status = normalizeTimelineStatus(rest.end, rest.status);
					validateTimeline(rest.start, rest.end, status);

					const formationData = {
						title: rest.title,
						start: rest.start,
						end: rest.end ?? null,
						status,
						organismeFormation: rest.organismeFormation ?? null,
						order,
						settings: settings ?? {},
					};

					if (formationId) {
						await tx.cvFormation.update({
							where: { id: formationId },
							data: formationData,
						});
					} else {
						const created = await tx.cvFormation.create({
							data: {
								cvId: id,
								...formationData,
							},
						});
						formationId = created.id;
					}
				}
			}

			// ——— 8. Certifications (replace) ———
			if (datas.certification) {
				const items = datas.certification.content;
				const itemsToSave = items.filter((i) => (i.content.title ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((certificationId): certificationId is string => !!certificationId);

				if (keepIds.length === 0) {
					await tx.cvCertification.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvCertification.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvCertification.updateMany({
					where: { cvId: id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let certificationId = item.id;

					const certificationData = {
						title: rest.title,
						organismeCertification: rest.organismeCertification ?? null,
						order,
						settings: settings ?? {},
					};

					if (certificationId) {
						await tx.cvCertification.update({
							where: { id: certificationId },
							data: certificationData,
						});
					} else {
						const created = await tx.cvCertification.create({
							data: {
								cvId: id,
								...certificationData,
							},
						});
						certificationId = created.id;
					}
				}
			}

			// ——— 9. Prizes (replace) ———
			if (datas.prize) {
				const items = datas.prize.content;
				const itemsToSave = items.filter((i) => (i.content.title ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((prizeId): prizeId is string => !!prizeId);

				if (keepIds.length === 0) {
					await tx.cvPrize.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvPrize.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvPrize.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let prizeId = item.id;

					const prizeData = {
						title: rest.title,
						domaine: rest.domaine,
						order,
						settings: settings ?? {},
					};

					if (prizeId) {
						await tx.cvPrize.update({
							where: { id: prizeId },
							data: prizeData,
						});
					} else {
						const created = await tx.cvPrize.create({
							data: {
								cvId: id,
								...prizeData,
							},
						});
						prizeId = created.id;
					}
				}
			}

			// ——— 10. Expertises (replace) ———
			if (datas.expertise) {
				const items = datas.expertise.content;
				const itemsToSave = items.filter((i) => (i.content.title ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((expertiseId): expertiseId is string => !!expertiseId);

				if (keepIds.length === 0) {
					await tx.cvExpertise.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvExpertise.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvExpertise.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let expertiseId = item.id;

					const expertiseData = {
						title: rest.title,
						level: rest.level,
						order,
						settings: settings ?? {},
					};

					if (expertiseId) {
						await tx.cvExpertise.update({
							where: { id: expertiseId },
							data: expertiseData,
						});
					} else {
						const created = await tx.cvExpertise.create({
							data: {
								cvId: id,
								...expertiseData,
							},
						});
						expertiseId = created.id;
					}
				}
			}

			// ——— 11. Philosophy (replace) ———
			if (datas.philosophy) {
				const { settings, ...rest } = datas.philosophy.content;
				await tx.cvPhilosophy.upsert({
					where: { cvId: id },
					create: {
						cvId: id,
						citation: rest.citation,
						author: rest.author ?? null,
						settings: settings ?? {},
					},
					update: {
						citation: rest.citation,
						author: rest.author ?? null,
						settings: settings ?? {},
					},
				});
			}

			// ——— 12. Social Media (replace) ———
			if (datas.socialMedia) {
				const items = datas.socialMedia.content;
				const itemsToSave = items.filter(
					(i) =>
						(i.content.username ?? "").trim().length > 0 ||
						(i.content.socialNetwork ?? "").trim().length > 0,
				);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((socialMediaId): socialMediaId is string => !!socialMediaId);

				if (keepIds.length === 0) {
					await tx.cvSocialMedia.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvSocialMedia.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvSocialMedia.updateMany({
					where: { cvId: id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let socialMediaId = item.id;

					const socialMediaData = {
						socialNetwork: rest.socialNetwork ?? null,
						username: rest.username,
						icon: rest.icon,
						order,
						settings: settings ?? {},
					};

					if (socialMediaId) {
						await tx.cvSocialMedia.update({
							where: { id: socialMediaId },
							data: socialMediaData,
						});
					} else {
						const created = await tx.cvSocialMedia.create({
							data: {
								cvId: id,
								...socialMediaData,
							},
						});
						socialMediaId = created.id;
					}
				}
			}

			// ——— 13. Passion (replace) ———
			if (datas.passion) {
				const items = datas.passion.content;
				const itemsToSave = items.filter((i) => (i.content.title ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((passionId): passionId is string => !!passionId);

				if (keepIds.length === 0) {
					await tx.cvPassion.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvPassion.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvPassion.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let passionId = item.id;

					const passionData = {
						title: rest.title,
						icon: rest.icon,
						order,
						settings: settings ?? {},
					};

					if (passionId) {
						await tx.cvPassion.update({
							where: { id: passionId },
							data: passionData,
						});
					} else {
						const created = await tx.cvPassion.create({
							data: { cvId: id, ...passionData },
						});
						passionId = created.id;
					}
				}
			}

			// ——— 14. Language (replace) ———
			if (datas.language) {
				const items = datas.language.content;
				const itemsToSave = items.filter((i) => (i.content.name ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((languageId): languageId is string => !!languageId);

				if (keepIds.length === 0) {
					await tx.cvLanguage.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvLanguage.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvLanguage.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let languageId = item.id;

					const languageData = {
						name: rest.name,
						level: rest.level,
						order,
						settings: settings ?? {},
					};

					if (languageId) {
						await tx.cvLanguage.update({
							where: { id: languageId },
							data: languageData,
						});
					} else {
						const created = await tx.cvLanguage.create({
							data: { cvId: id, ...languageData },
						});
						languageId = created.id;
					}
				}
			}

			// ——— 15. Publication (replace) ———
			if (datas.publication) {
				const items = datas.publication.content;
				const itemsToSave = items.filter((i) => (i.content.title ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((publicationId): publicationId is string => !!publicationId);

				if (keepIds.length === 0) {
					await tx.cvPublication.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvPublication.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvPublication.updateMany({
					where: { cvId: id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let publicationId = item.id;

					validateTimeline(rest.start, rest.end);

					const publicationData = {
						title: rest.title,
						start: rest.start,
						end: rest.end ?? null,
						journalName: rest.journalName ?? null,
						description: rest.description ?? null,
						url: rest.url ?? null,
						order,
						settings: settings ?? {},
					};

					if (publicationId) {
						await tx.cvPublication.update({
							where: { id: publicationId },
							data: publicationData,
						});
					} else {
						const created = await tx.cvPublication.create({
							data: {
								cvId: id,
								...publicationData,
							},
						});
						publicationId = created.id;
					}
				}
			}

			// ——— 16. Strength (replace) ———
			if (datas.strength) {
				const items = datas.strength.content;
				const itemsToSave = items.filter((i) => (i.content.title ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((strengthId): strengthId is string => !!strengthId);

				if (keepIds.length === 0) {
					await tx.cvStrength.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvStrength.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvStrength.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let strengthId = item.id;

					const strengthData = {
						title: rest.title,
						icon: rest.icon ?? null,
						description: rest.description ?? null,
						order,
						settings: settings ?? {},
					};

					if (strengthId) {
						await tx.cvStrength.update({
							where: { id: strengthId },
							data: strengthData,
						});
					} else {
						const created = await tx.cvStrength.create({
							data: { cvId: id, ...strengthData },
						});
						strengthId = created.id;
					}
				}
			}

			// ——— 16b. Stat (replace) ———
			if (datas.stat) {
				const items = datas.stat.content;
				const itemsToSave = items.filter(
					(i) =>
						(i.content.label ?? "").trim().length > 0 && (i.content.value ?? "").trim().length > 0,
				);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((statId): statId is string => !!statId);

				if (keepIds.length === 0) {
					await tx.cvStat.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvStat.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvStat.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let statId = item.id;

					const statData = {
						label: rest.label,
						value: rest.value,
						order,
						settings: settings ?? {},
					};

					if (statId) {
						await tx.cvStat.update({
							where: { id: statId },
							data: statData,
						});
					} else {
						const created = await tx.cvStat.create({
							data: { cvId: id, ...statData },
						});
						statId = created.id;
					}
				}
			}

			// ——— 17. Achievement (replace) ———
			if (datas.achievement) {
				const items = datas.achievement.content;
				const itemsToSave = items.filter((i) => (i.content.title ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((achievementId): achievementId is string => !!achievementId);

				if (keepIds.length === 0) {
					await tx.cvAchievement.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvAchievement.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvAchievement.updateMany({
					where: { cvId: id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let achievementId = item.id;

					const achievementData = {
						title: rest.title,
						description: rest.description ?? null,
						year: rest.year ?? null,
						technology: rest.technology ?? null,
						order,
						settings: settings ?? {},
					};

					if (achievementId) {
						await tx.cvAchievement.update({
							where: { id: achievementId },
							data: achievementData,
						});
					} else {
						const created = await tx.cvAchievement.create({
							data: { cvId: id, ...achievementData },
						});
						achievementId = created.id;
					}
				}
			}

			// ——— 18. Education (replace) ———
			if (datas.education) {
				const items = datas.education.content;
				const itemsToSave = items.filter((i) => (i.content.school ?? "").trim().length > 0);
				const keepIds = itemsToSave
					.map((item) => item.id)
					.filter((educationId): educationId is string => !!educationId);

				if (keepIds.length === 0) {
					await tx.cvEducation.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvEducation.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvEducation.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(itemsToSave, 1)) {
					const { settings, ...rest } = item.content;

					let educationId = item.id;

					const obtained = normalizeTimelineStatus(rest.end, rest.obtained);
					validateTimeline(rest.start, rest.end, obtained);

					const educationData = {
						title: rest.title,
						school: rest.school,
						degree: rest.degree,
						city: rest.city ?? null,
						start: rest.start,
						end: rest.end ?? null,
						obtained,
						order,
						settings: settings ?? {},
					};

					if (educationId) {
						await tx.cvEducation.update({
							where: { id: educationId },
							data: educationData,
						});
					} else {
						const created = await tx.cvEducation.create({
							data: {
								cvId: id,
								...educationData,
							},
						});
						educationId = created.id;
					}
				}
			}

			// ——— 19. Skill Group (replace) ———
			if (datas.skillGroup) {
				const items = datas.skillGroup.content;
				const keepIds = items
					.map((item) => item.id)
					.filter((skillGroupId): skillGroupId is string => !!skillGroupId);

				if (keepIds.length === 0) {
					await tx.cvSkillGroup.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvSkillGroup.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvSkillGroup.updateMany({
					where: { cvId: id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 1)) {
					const { skills, settings, ...rest } = item.content;
					let skillGroupId = item.id;
					const skillGroupData = {
						title: rest.title ?? null,
						order,
						settings: settings ?? {},
					};
					if (skillGroupId) {
						await tx.cvSkillGroup.update({
							where: { id: skillGroupId },
							data: skillGroupData,
						});
					} else {
						const created = await tx.cvSkillGroup.create({
							data: { cvId: id, ...skillGroupData },
						});
						skillGroupId = created.id;
					}
					// skills nested — ton bloc tx.cvSkill est déjà bon
					const skillRows = await tx.cvSkill.findMany({ where: { groupId: skillGroupId } });
					const skillsResolved = [];
					for (const link of skills.filter(
						(s) => (s.content.name ?? "").trim().length > 0 || !!s.content.skillId,
					)) {
						const { name, skillId: id } = link.content;
						skillsResolved.push({ ...link, catalogId: await resolveSkillId(tx, { name, id }) });
					}
					const skillsToSave = planCatalogLinks(
						skillsResolved,
						skillRows.map((row) => ({ id: row.id, catalogId: row.skillId })),
					);
					const skillKeepIds = skillsToSave.map((s) => s.id).filter((id): id is string => !!id);
					await tx.cvSkill.deleteMany({
						where:
							skillKeepIds.length === 0
								? { groupId: skillGroupId }
								: { groupId: skillGroupId, id: { notIn: skillKeepIds } },
					});
					await tx.cvSkill.updateMany({ where: { groupId: skillGroupId }, data: RELEASE_ORDER });
					for (const { item: s, order: sOrder } of withUniqueOrder(skillsToSave, 1)) {
						const data = {
							skillId: s.catalogId,
							level: s.content.level,
							order: sOrder,
						};
						if (s.id) {
							await tx.cvSkill.update({ where: { id: s.id }, data });
						} else {
							await tx.cvSkill.create({
								data: {
									groupId: skillGroupId,
									skillId: s.catalogId,
									level: s.content.level,
									order: sOrder,
								},
							});
						}
					}
				}
			}

			// ——— 20. Competence Group (replace) ———
			if (datas.competenceGroup) {
				const items = datas.competenceGroup.content;
				const keepIds = items
					.map((item) => item.id)
					.filter((competenceGroupId): competenceGroupId is string => !!competenceGroupId);

				if (keepIds.length === 0) {
					await tx.cvCompetenceGroup.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvCompetenceGroup.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvCompetenceGroup.updateMany({
					where: { cvId: id },
					data: RELEASE_ORDER,
				});
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 1)) {
					const { competences, settings, ...rest } = item.content;
					let competenceGroupId = item.id;
					const competenceGroupData = {
						title: rest.title ?? null,
						order,
						settings: settings ?? {},
					};
					if (competenceGroupId) {
						await tx.cvCompetenceGroup.update({
							where: { id: competenceGroupId },
							data: competenceGroupData,
						});
					} else {
						const created = await tx.cvCompetenceGroup.create({
							data: { cvId: id, ...competenceGroupData },
						});
						competenceGroupId = created.id;
					}
					const competenceRows = await tx.cvCompetence.findMany({
						where: { groupId: competenceGroupId },
					});
					const competencesResolved = [];
					for (const link of competences.filter(
						(c) => (c.content.name ?? "").trim().length > 0 || !!c.content.competenceId,
					)) {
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
					const competenceKeepIds = competencesToSave
						.map((c) => c.id)
						.filter((competenceId): competenceId is string => !!competenceId);
					await tx.cvCompetence.deleteMany({
						where:
							competenceKeepIds.length === 0
								? { groupId: competenceGroupId }
								: {
										groupId: competenceGroupId,
										id: { notIn: competenceKeepIds },
									},
					});
					await tx.cvCompetence.updateMany({
						where: { groupId: competenceGroupId },
						data: RELEASE_ORDER,
					});
					for (const { item: c, order: cOrder } of withUniqueOrder(competencesToSave, 1)) {
						const data = {
							competenceId: c.catalogId,
							order: cOrder,
						};
						if (c.id) {
							await tx.cvCompetence.update({ where: { id: c.id }, data });
						} else {
							await tx.cvCompetence.create({
								data: { groupId: competenceGroupId, ...data },
							});
						}
					}
				}
			}

			// ——— 21. Tag Group (replace) ———
			if (datas.tagGroup) {
				const items = datas.tagGroup.content;
				const keepIds = items
					.map((item) => item.id)
					.filter((tagGroupId): tagGroupId is string => !!tagGroupId);

				if (keepIds.length === 0) {
					await tx.cvTagGroup.deleteMany({ where: { cvId: id } });
				} else {
					await tx.cvTagGroup.deleteMany({
						where: { cvId: id, id: { notIn: keepIds } },
					});
				}

				const owned = await tx.cvTagGroup.updateMany({ where: { cvId: id }, data: RELEASE_ORDER });
				assertOwnedItems(keepIds, owned.count);
				for (const { item, order } of withUniqueOrder(items, 1)) {
					const { tags, settings, ...rest } = item.content;
					let tagGroupId = item.id;
					const tagGroupData = {
						title: rest.title ?? null,
						order,
						settings: settings ?? {},
					};
					if (tagGroupId) {
						await tx.cvTagGroup.update({
							where: { id: tagGroupId },
							data: tagGroupData,
						});
					} else {
						const created = await tx.cvTagGroup.create({
							data: { cvId: id, ...tagGroupData },
						});
						tagGroupId = created.id;
					}
					const tagRows = await tx.cvTag.findMany({ where: { groupId: tagGroupId } });
					const tagsResolved = [];
					for (const link of tags.filter(
						(t) => (t.content.name ?? "").trim().length > 0 || !!t.content.tagId,
					)) {
						const { name, tagId: id } = link.content;
						tagsResolved.push({ ...link, catalogId: await resolveTagId(tx, { name, id }) });
					}
					const tagsToSave = planCatalogLinks(
						tagsResolved,
						tagRows.map((row) => ({ id: row.id, catalogId: row.tagId })),
					);
					const tagKeepIds = tagsToSave
						.map((t) => t.id)
						.filter((tagId): tagId is string => !!tagId);
					await tx.cvTag.deleteMany({
						where:
							tagKeepIds.length === 0
								? { groupId: tagGroupId }
								: {
										groupId: tagGroupId,
										id: { notIn: tagKeepIds },
									},
					});
					await tx.cvTag.updateMany({ where: { groupId: tagGroupId }, data: RELEASE_ORDER });
					for (const { item: t, order: tOrder } of withUniqueOrder(tagsToSave, 1)) {
						const data = {
							tagId: t.catalogId,
							order: tOrder,
						};
						if (t.id) {
							await tx.cvTag.update({ where: { id: t.id }, data });
						} else {
							await tx.cvTag.create({
								data: { groupId: tagGroupId, ...data },
							});
						}
					}
				}
			}

			// ——— 21. Modules (replace) ———
			await tx.cVModule.deleteMany({ where: { cvId: id } });

			if (modules.length > 0) {
				const normalized = compactActiveOrders(modules as TemplateModule[]);
				await tx.cVModule.createMany({
					data: normalized.map((mod) => ({
						cvId: id,
						type: mod.type,
						title: mod.title ?? null,
						column: mod.column ?? 0,
						order: mod.order,
						isActive: mod.isActive ?? true,
						settings: mod.settings ?? {},
					})),
				});
			}

			return id;
		});

		await userService.grantMilestoneGift(userId, "FIRST_CV_SAVED");

		return cvService.findById(cvId ?? "");
	}
}

export const cvSaveService = new CvSaveService();
