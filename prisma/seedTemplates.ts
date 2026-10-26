import "dotenv/config";
import { prisma } from "../lib/prisma";
import { seedCvTemplates } from "./seedDatas/seed.templates";

/** Upsert des templates seulement (sans toucher aux utilisateurs, couleurs ni billing). */
async function main() {
	const result = await seedCvTemplates(prisma);
	console.info("^^templates", result);
}

main()
	.catch((e) => {
		console.error(e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
