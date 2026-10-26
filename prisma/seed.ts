import { UserRole } from "../generated/prisma/enums";
import { prisma } from "../lib/prisma";
import { seedBilling } from "./seedDatas/seed.billing";
import colors from "./seedDatas/seed.colors.json";
import { seedDemoCvs } from "./seedDatas/seed.demoCvs";
import { seedCvTemplates } from "./seedDatas/seed.templates";
import users from "./seedDatas/seed.users.json";
import "dotenv/config";
import { hash } from "bcrypt";
import type { Prisma } from "../generated/prisma/client";

async function main() {
	console.log("🌱 Démarrage des seeds...");

	await deleteUsers();
	await deleteColors();
	await deleteBilling();

	const usersResult = await buildUsers();
	console.info("^^usersResult", usersResult);
	const colorsResult = await buildColors();
	console.info("^^colors", colorsResult);
	const templatesResult = await seedCvTemplates(prisma);
	console.info("^^templates", templatesResult);

	const demoCvs = await seedDemoCvs(prisma, usersResult[0]!.id);
	console.info("^^cv exemples créés", demoCvs);

	await seedBilling(prisma);
	console.info("^^billing (tarifs IA + packs) seedé");

	console.log("✅ Seeds terminés !");
}

async function deleteUsers() {
	await prisma.user.deleteMany();
}

async function deleteColors() {
	await prisma.color.deleteMany();
}

async function deleteBilling() {
	await prisma.creditPack.deleteMany();
	await prisma.aiFeaturePrice.deleteMany();
}

function seedUserRole(role: string | undefined): UserRole | undefined {
	if (role === UserRole.ADMIN) return UserRole.ADMIN;
	if (role === UserRole.USER) return UserRole.USER;
	return undefined;
}

/**
 * buildUsers — séquentiel (peu d’entrées ; évite de saturer le pool).
 */
async function buildUsers() {
	const result = [];
	for (const el of users) {
		const hashedPassword = await hash(el.password, 12);
		const role = seedUserRole("role" in el ? el.role : undefined);
		const data: Prisma.UserCreateInput = {
			name: el.name,
			email: el.email,
			image: el.image,
			password: hashedPassword,
			emailVerified: el.emailVerified ? new Date(el.emailVerified) : null,
			...("freeDownloadsRemaining" in el
				? { freeDownloadsRemaining: el.freeDownloadsRemaining }
				: {}),
			...(role ? { role } : {}),
		};
		result.push(await prisma.user.create({ data }));
	}
	return result;
}

/**
 * buildColors — createMany = 1 requête (le Promise.all d’avant saturait Postgres).
 */
async function buildColors() {
	return prisma.color.createMany({
		data: colors.map((el) => ({ ...el })),
	});
}

main()
	.catch((e) => {
		console.error(e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
