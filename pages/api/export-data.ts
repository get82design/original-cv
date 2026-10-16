import type { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../server/auth";
import { buildUserDataZip } from "../../src/services/user/exportUserDataZip";

/** Portabilité RGPD : ZIP des données de l'utilisateur connecté (userId issu de la session). */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
	if (req.method !== "GET") {
		res.setHeader("Allow", "GET");
		return res.status(405).json({ error: "Méthode non autorisée" });
	}
	const session = await getServerSession(req, res, authOptions);
	if (!session?.user?.id) {
		return res.status(401).json({ error: "Non authentifié" });
	}
	try {
		const zip = await buildUserDataZip(session.user.id);
		const day = new Date().toISOString().slice(0, 10);
		res.setHeader("Content-Type", "application/zip");
		res.setHeader("Content-Disposition", `attachment; filename="mes-donnees-${day}.zip"`);
		res.setHeader("Cache-Control", "no-store");
		return res.status(200).send(Buffer.from(zip));
	} catch (err) {
		console.error("[api/export-data]", err);
		return res.status(500).json({ error: "Export impossible" });
	}
}
