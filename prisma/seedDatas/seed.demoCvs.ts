import type { PrismaClient } from "../../generated/prisma/client";
import { DEMO_PROFILES } from "../../src/features/models-list/demoProfiles";
import { buildDemoCvInput } from "../../src/features/models-list/demoProfiles/buildDemoCvInput";
import { templateNamesForDemoProfile } from "../../src/features/models-list/demoProfiles/templateAssociation";
import { CvSaveService } from "../../src/services/cv/cvSaveService";
import { ProfileSaveService } from "../../src/services/profile/profileSaveService";
import { PREMIUM_SEED_TEMPLATE_NAMES } from "./cv-template";

/**
 * Template du CV exemple d’un profil : le premier (ordre alphabétique) des templates
 * qui lui sont associés dans la galerie, en préférant un modèle gratuit.
 */
export function demoCvTemplateName(profileId: string): string {
	const names = templateNamesForDemoProfile(profileId);
	const free = names.find((name) => !PREMIUM_SEED_TEMPLATE_NAMES.has(name));
	const chosen = free ?? names[0];
	if (!chosen) throw new Error(`Aucun template associé au profil exemple « ${profileId} »`);
	return chosen;
}

/**
 * Crée un CV par profil exemple sur le compte donné (idempotent : un CV déjà présent
 * avec le même titre est conservé). Le profil du compte reprend le premier profil.
 */
export async function seedDemoCvs(prisma: PrismaClient, userId: string) {
	const cvSaveService = new CvSaveService();

	// Un CV par profil : on relève la limite du compte démo si besoin.
	await prisma.user.update({
		where: { id: userId },
		data: { maxCvs: Math.max(DEMO_PROFILES.length, 1) },
	});

	const created: string[] = [];
	for (const profile of DEMO_PROFILES) {
		const title = `CV - ${profile.header.prenom} ${profile.header.nom}`;
		const existing = await prisma.cV.findFirst({ where: { userId, title }, select: { id: true } });
		if (existing) continue;

		const templateName = demoCvTemplateName(profile.id);
		const template = await prisma.cVTemplate.findFirst({ where: { name: templateName } });
		if (!template) throw new Error(`Template ${templateName} introuvable`);

		await cvSaveService.save(userId, buildDemoCvInput(profile, template));
		created.push(`${title} (${templateName})`);
	}

	// Profil du compte démo (même vivier de stats) pour tester l’import depuis le profil.
	const first = DEMO_PROFILES[0];
	if (first) {
		await new ProfileSaveService().save(userId, {
			firstName: first.header.prenom,
			lastName: first.header.nom,
			email: first.header.email,
			phone: first.header.phone,
			location: first.header.location,
			drivingLicenses: [],
			hasVehicle: false,
			stats: first.stat.map((s, i) => ({
				clientKey: `stat-${i + 1}`,
				order: i + 1,
				content: { value: s.value, label: s.label },
			})),
		});
	}

	return created;
}
