import z from "zod";
import { skillService } from "../../../src/services/commons/skillService";
import {
	createSkillBaseSchema,
	updateSkillBaseSchema,
} from "../../../src/services/schemas/skillBase.schema";
import { adminProcedure, protectedProcedure, router } from "../trpc";

export const skillBaseRouter = router({
	create: protectedProcedure.input(createSkillBaseSchema).mutation(async ({ input }) => {
		return skillService.create(input);
	}),
	findAll: protectedProcedure.query(async () => {
		return skillService.findAll();
	}),
	// Entrée commune à tous les comptes : un utilisateur en crée, seul un admin renomme ou supprime.
	update: adminProcedure
		.input(z.object({ id: z.string(), data: updateSkillBaseSchema }))
		.mutation(async ({ input }) => {
			return skillService.update(input.id, input.data);
		}),
	delete: adminProcedure.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
		return skillService.delete(input.id);
	}),
});
