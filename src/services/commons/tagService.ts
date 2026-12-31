import { prisma } from "../../../lib/prisma";
import { ConflictError, NotFoundError } from "../errors";
import type { CreateTagSourceInput, UpdateTagSourceInput } from "../schemas/tagSource.schema";
import { cleanCatalogName, findCatalogEntry, resolveTagId } from "./catalogEntry";

export class TagService {
	async create(data: CreateTagSourceInput) {
		const id = await resolveTagId(prisma, { name: data.name, id: undefined });

		return await prisma.tag.findUniqueOrThrow({ where: { id } });
	}

	async findAll() {
		return await prisma.tag.findMany({
			orderBy: {
				name: "asc",
			},
		});
	}

	async update(id: string, data: UpdateTagSourceInput) {
		const tag = await prisma.tag.findUnique({
			where: {
				id,
			},
		});

		if (!tag) {
			throw new NotFoundError("Tag not found");
		}

		const name = cleanCatalogName(data.name ?? "");
		const existingTag = await findCatalogEntry(prisma, "Tag", name);

		// Corriger sa propre écriture (« exCEL » → « Excel ») n'est pas un conflit.
		if (existingTag && existingTag.id !== id) {
			throw new ConflictError("Tag already exists");
		}

		return await prisma.tag.update({
			where: {
				id,
			},
			data: {
				name,
			},
		});
	}

	async delete(id: string) {
		const tag = await prisma.tag.findUnique({
			where: {
				id,
			},
		});

		if (!tag) {
			throw new NotFoundError("Tag not found");
		}

		const usedTag = await prisma.tag.findFirst({
			where: {
				id,
				OR: [
					{
						cvTags: {
							some: {},
						},
					},
					{
						profileTags: {
							some: {},
						},
					},
				],
			},
		});

		if (usedTag) {
			throw new ConflictError(
				"TAG_ALREADY_USED",
				"This tag is already used and cannot be deleted.",
			);
		}

		return await prisma.tag.delete({
			where: {
				id,
			},
		});
	}
}

export const tagService = new TagService();
