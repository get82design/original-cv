import { prisma } from "../../../lib/prisma";
import { compactOrder } from "../../utils/compactOrder";
import { reorderItems } from "../../utils/reorderCvItems";
import { ConflictError, NotFoundError } from "../errors";
import type { CreatePassionInput, UpdatePassionInput } from "../schemas/passion.schema";

export class ProfilePassionService {
	async create(profileId: string, data: CreatePassionInput) {
		const profile = await prisma.profile.findUnique({
			where: {
				id: profileId,
			},
			select: {
				id: true,
			},
		});

		if (!profile) {
			throw new NotFoundError("Profile", profileId);
		}

		const existingOrder = await prisma.passion.findUnique({
			where: {
				profileId_order: {
					profileId,
					order: data.order ?? 0,
				},
			},
		});

		if (existingOrder) {
			throw new ConflictError(
				"PROFILE_PASSION_ORDER_ALREADY_EXISTS",
				"This order is already used for this Profile.",
			);
		}

		return prisma.passion.create({
			data: {
				profileId,
				title: data.title,
				icon: data.icon,
				order: data.order ?? 0,
			},
		});
	}

	async findAllByProfileId(profileId: string) {
		return prisma.passion.findMany({
			where: {
				profileId,
			},
			orderBy: {
				order: "asc",
			},
		});
	}

	async update(id: string, data: UpdatePassionInput) {
		const passion = await prisma.passion.findUnique({
			where: {
				id,
			},
		});

		if (!passion) {
			throw new NotFoundError("Profile Passion", id);
		}

		return prisma.passion.update({
			where: {
				id,
			},
			data: {
				...(data.title !== undefined ? { title: data.title } : {}),
				...(data.icon !== undefined ? { icon: data.icon } : {}),
			},
		});
	}

	async move(id: string, newOrder: number) {
		if (newOrder < 1) {
			throw new Error("Invalid order");
		}

		const passion = await prisma.passion.findUnique({
			where: {
				id,
			},
		});

		if (!passion) {
			throw new NotFoundError("Profile Passion", id);
		}

		if (passion.order === newOrder) {
			return passion;
		}

		return prisma.$transaction(async (tx) => {
			const passions = await tx.passion.findMany({
				where: {
					profileId: passion.profileId,
				},
				orderBy: {
					order: "asc",
				},
			});

			const reordered = reorderItems(passions, id, newOrder);

			// On libère la contrainte unique
			for (const { item, order } of reordered) {
				await tx.passion.update({
					where: {
						id: item.id,
					},
					data: {
						order: -order,
					},
				});
			}

			// On applique les nouveaux ordres
			for (const { item, order } of reordered) {
				await tx.passion.update({
					where: {
						id: item.id,
					},
					data: {
						order,
					},
				});
			}

			return tx.passion.findUnique({
				where: {
					id,
				},
			});
		});
	}

	async delete(id: string) {
		const passion = await prisma.passion.findUnique({
			where: {
				id,
			},
		});

		if (!passion) {
			throw new NotFoundError("Profile Passion", id);
		}

		return prisma.$transaction(async (tx) => {
			await tx.passion.delete({
				where: {
					id,
				},
			});

			const passions = await tx.passion.findMany({
				where: {
					profileId: passion.profileId,
				},
				orderBy: {
					order: "asc",
				},
			});

			const compacted = compactOrder(passions);

			for (const { item, order } of compacted) {
				await tx.passion.update({
					where: {
						id: item.id,
					},
					data: {
						order: -order,
					},
				});
			}

			for (const { item, order } of compacted) {
				await tx.passion.update({
					where: {
						id: item.id,
					},
					data: {
						order,
					},
				});
			}
		});
	}
}

export const profilePassionService = new ProfilePassionService();
