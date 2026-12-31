import { prisma } from "../../../lib/prisma";
import { ConflictError, NotFoundError } from "../errors";
import type { CreateSkillBaseInput, UpdateSkillBaseInput } from "../schemas/skillBase.schema";
import { cleanCatalogName, findCatalogEntry, resolveSkillId } from "./catalogEntry";

export class SkillService {
	async create(data: CreateSkillBaseInput) {
		const id = await resolveSkillId(prisma, { name: data.name, id: undefined });

		return await prisma.skill.findUniqueOrThrow({ where: { id } });
	}

	async findAll() {
		return await prisma.skill.findMany({
			orderBy: {
				name: "asc",
			},
		});
	}

	async update(id: string, data: UpdateSkillBaseInput) {
		const skill = await prisma.skill.findUnique({
			where: {
				id,
			},
		});

		if (!skill) {
			throw new NotFoundError("Skill not found");
		}

		const name = cleanCatalogName(data.name ?? "");
		const existingSkill = await findCatalogEntry(prisma, "Skill", name);

		// Corriger sa propre écriture (« exCEL » → « Excel ») n'est pas un conflit.
		if (existingSkill && existingSkill.id !== id) {
			throw new ConflictError("Skill already exists");
		}

		return await prisma.skill.update({
			where: {
				id,
			},
			data: {
				name,
			},
		});
	}

	async delete(id: string) {
		const skill = await prisma.skill.findUnique({
			where: {
				id,
			},
		});

		if (!skill) {
			throw new NotFoundError("Skill not found");
		}

		const usedSkill = await prisma.skill.findFirst({
			where: {
				id,
				OR: [
					{
						cvSkills: {
							some: {},
						},
					},
					{
						profileSkills: {
							some: {},
						},
					},
				],
			},
		});

		if (usedSkill) {
			throw new ConflictError(
				"SKILL_ALREADY_USED",
				"This skill is already used and cannot be deleted.",
			);
		}

		return await prisma.skill.delete({
			where: {
				id,
			},
		});
	}
}

export const skillService = new SkillService();
