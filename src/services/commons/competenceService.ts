import { prisma } from "../../../lib/prisma";
import { ConflictError, NotFoundError } from "../errors";
import type {
	CreateCompetenceSourceInput,
	UpdateCompetenceSourceInput,
} from "../schemas/competenceSource.schema";
import { cleanCatalogName, findCatalogEntry, resolveCompetenceId } from "./catalogEntry";

export class CompetenceService {
	async create(data: CreateCompetenceSourceInput) {
		const id = await resolveCompetenceId(prisma, { name: data.name, id: undefined });

		return await prisma.competence.findUniqueOrThrow({ where: { id } });
	}

	async findAll() {
		return await prisma.competence.findMany({
			orderBy: {
				name: "asc",
			},
		});
	}

	async update(id: string, data: UpdateCompetenceSourceInput) {
		const competence = await prisma.competence.findUnique({
			where: {
				id,
			},
		});

		if (!competence) {
			throw new NotFoundError("Competence not found");
		}

		const name = cleanCatalogName(data.name ?? "");
		const existingCompetence = await findCatalogEntry(prisma, "Competence", name);

		// Corriger sa propre écriture (« exCEL » → « Excel ») n'est pas un conflit.
		if (existingCompetence && existingCompetence.id !== id) {
			throw new ConflictError("Competence already exists");
		}

		return await prisma.competence.update({
			where: {
				id,
			},
			data: {
				name,
			},
		});
	}

	async delete(id: string) {
		const competence = await prisma.competence.findUnique({
			where: {
				id,
			},
		});

		if (!competence) {
			throw new NotFoundError("Competence not found");
		}

		const usedCompetence = await prisma.competence.findFirst({
			where: {
				id,
				OR: [
					{
						cvCompetences: {
							some: {},
						},
					},
					{
						profileCompetences: {
							some: {},
						},
					},
				],
			},
		});

		if (usedCompetence) {
			throw new ConflictError(
				"COMPETENCE_ALREADY_USED",
				"This competence is already used and cannot be deleted.",
			);
		}

		return await prisma.competence.delete({
			where: {
				id,
			},
		});
	}
}

export const competenceService = new CompetenceService();
