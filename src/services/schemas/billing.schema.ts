import { z } from "zod";

export const createCreditPackCheckoutSchema = z.object({
	packId: z.string().min(1),
});
