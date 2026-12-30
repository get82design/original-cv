import z from "zod";
import { tagService } from "../../../src/services/commons/tagService";
import {
	createTagSourceSchema,
	updateTagSourceSchema,
} from "../../../src/services/schemas/tagSource.schema";
import { adminProcedure, protectedProcedure, router } from "../trpc";

export const tagBaseRouter = router({
	create: protectedProcedure.input(createTagSourceSchema).mutation(async ({ input }) => {
		return tagService.create(input);
	}),
	findAll: protectedProcedure.query(async () => {
		return tagService.findAll();
	}),
	// Entrée commune à tous les comptes : un utilisateur en crée, seul un admin renomme ou supprime.
	update: adminProcedure
		.input(z.object({ id: z.string(), data: updateTagSourceSchema }))
		.mutation(async ({ input }) => {
			return tagService.update(input.id, input.data);
		}),
	delete: adminProcedure.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
		return tagService.delete(input.id);
	}),
});
