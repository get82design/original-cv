import { timingSafeEqual } from "node:crypto";
import type { NextApiRequest, NextApiResponse } from "next";
import { userService } from "../../../src/services/user/userService";

function isAuthorized(req: NextApiRequest): boolean {
	const secret = process.env.CRON_SECRET;
	if (!secret) return false;
	const header = req.headers.authorization ?? "";
	const expected = Buffer.from(`Bearer ${secret}`);
	const received = Buffer.from(header);
	return received.length === expected.length && timingSafeEqual(received, expected);
}

/**
 * CRON quotidien : purge définitive des comptes supprimés depuis plus de 30 jours.
 * Protégé par `Authorization: Bearer $CRON_SECRET` (format envoyé par Vercel Cron) ;
 * sans `CRON_SECRET` configuré, la route est fermée.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
	if (req.method !== "GET" && req.method !== "POST") {
		res.setHeader("Allow", "GET, POST");
		return res.status(405).json({ error: "Méthode non autorisée" });
	}
	if (!isAuthorized(req)) {
		return res.status(401).json({ error: "Non autorisé" });
	}
	try {
		const result = await userService.purgeExpiredAccounts();
		return res.status(200).json(result);
	} catch (err) {
		console.error("[api/cron/purge-deleted-accounts]", err);
		return res.status(500).json({ error: "Purge impossible" });
	}
}
