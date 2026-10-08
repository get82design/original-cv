import type { NextApiRequest, NextApiResponse } from "next";
import { stripeCheckoutService } from "../../../src/services/billing/stripeCheckoutService";
import { NotFoundError, ValidationError } from "../../../src/services/errors";

export const config = {
	api: {
		bodyParser: false,
	},
};

async function readRawBody(req: NextApiRequest): Promise<Buffer> {
	const chunks: Buffer[] = [];
	for await (const chunk of req) {
		chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
	}
	return Buffer.concat(chunks);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
	if (req.method !== "POST") {
		res.setHeader("Allow", "POST");
		res.status(405).json({ error: "Méthode non autorisée" });
		return;
	}

	const signature = req.headers["stripe-signature"];
	if (!signature || Array.isArray(signature)) {
		res.status(400).json({ error: "Signature Stripe manquante" });
		return;
	}

	try {
		const rawBody = await readRawBody(req);
		const result = await stripeCheckoutService.handleWebhook(rawBody, signature);
		res.status(200).json(result);
	} catch (err) {
		if (err instanceof ValidationError || err instanceof NotFoundError) {
			res.status(400).json({ error: err.message });
			return;
		}
		res.status(500).json({ error: "Erreur webhook" });
	}
}
