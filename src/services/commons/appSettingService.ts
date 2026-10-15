import { prisma } from "../../../lib/prisma";

/** Réglages clé / valeur (texte) modifiables en admin. */
export class AppSettingService {
	async getMany(keys: string[]): Promise<Record<string, string>> {
		const rows = await prisma.appSetting.findMany({ where: { key: { in: keys } } });
		return Object.fromEntries(rows.map((row) => [row.key, row.value]));
	}

	/** `null` supprime le réglage (retour à la valeur par défaut / env). */
	async set(key: string, value: string | null): Promise<void> {
		if (value === null) {
			await prisma.appSetting.deleteMany({ where: { key } });
			return;
		}
		await prisma.appSetting.upsert({
			where: { key },
			create: { key, value },
			update: { value },
		});
	}
}

export const appSettingService = new AppSettingService();
