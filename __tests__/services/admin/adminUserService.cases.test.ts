import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { adminUserService } from "../../../src/services/admin/adminUserService";
import { NotFoundError, ValidationError } from "../../../src/services/errors";
import { createCV } from "../../utils/create-test-cv-full-flow";
import { createTestProfile } from "../../utils/create-test-profile";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

const uniq = () => `tok${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
const day = (n: number) => new Date(Date.UTC(2025, 0, n));

async function creditLogs(userId: string) {
	return prismaTest.adminCreditLog.findMany({
		where: { targetUserId: userId },
		orderBy: { createdAt: "asc" },
	});
}

describe("adminUserService — listUsers", () => {
	async function tokenUsers(n: number) {
		const token = uniq();
		const users = [];
		for (let i = 0; i < n; i++) {
			const u = await createTestUser();
			await prismaTest.user.update({
				where: { id: u.id },
				data: { name: `${token} ${i}`, createdAt: day(i + 1) },
			});
			users.push(u);
		}
		return { token, users };
	}

	it("pagine, trie du plus récent au plus ancien et renvoie le total", async () => {
		const { token, users } = await tokenUsers(3);

		const p1 = await adminUserService.listUsers({ search: token, page: 1, pageSize: 2 });
		const p2 = await adminUserService.listUsers({ search: token, page: 2, pageSize: 2 });

		expect(p1).toMatchObject({ total: 3, page: 1, pageSize: 2 });
		expect(p1.items.map((i) => i.id)).toEqual([users[2]?.id, users[1]?.id]);
		expect(p2.items.map((i) => i.id)).toEqual([users[0]?.id]);
	});

	it("applique les bornes de pagination (page ≥ 1, 1 ≤ taille ≤ 50) et les défauts", async () => {
		const { token } = await tokenUsers(1);

		expect(await adminUserService.listUsers({ search: token })).toMatchObject({
			page: 1,
			pageSize: 20,
		});
		expect(await adminUserService.listUsers({ search: token, page: 0, pageSize: 0 })).toMatchObject(
			{ page: 1, pageSize: 1 },
		);
		expect(
			await adminUserService.listUsers({ search: token, page: -5, pageSize: 999 }),
		).toMatchObject({ page: 1, pageSize: 50 });
	});

	it("page hors limites : aucun élément mais le total est conservé", async () => {
		const { token } = await tokenUsers(2);

		const res = await adminUserService.listUsers({ search: token, page: 9, pageSize: 10 });

		expect(res.items).toEqual([]);
		expect(res.total).toBe(2);
	});

	it("recherche insensible à la casse sur l'email et sur le nom", async () => {
		const user = await createTestUser();
		const token = uniq();
		await prismaTest.user.update({ where: { id: user.id }, data: { name: `Ada ${token}` } });

		const byName = await adminUserService.listUsers({ search: token.toUpperCase() });
		const byEmail = await adminUserService.listUsers({ search: user.email.toUpperCase() });

		expect(byName.items.map((i) => i.id)).toContain(user.id);
		expect(byEmail.items.map((i) => i.id)).toContain(user.id);
	});

	it("recherche trimée ; une recherche blanche n'est pas un filtre", async () => {
		const user = await createTestUser();
		const other = await createTestUser();

		const trimmed = await adminUserService.listUsers({ search: `  ${user.email}  ` });
		const blank = await adminUserService.listUsers({ search: "   ", pageSize: 50 });

		expect(trimmed.items.map((i) => i.id)).toEqual([user.id]);
		expect(blank.items.map((i) => i.id)).toEqual(expect.arrayContaining([user.id, other.id]));
	});

	it("filtre par plan", async () => {
		const { token, users } = await tokenUsers(2);
		await prismaTest.user.update({
			where: { id: users[0]?.id as string },
			data: { plan: "PREMIUM", subscriptionEnd: new Date("2030-01-01") },
		});

		const premium = await adminUserService.listUsers({ search: token, plan: "PREMIUM" });
		const free = await adminUserService.listUsers({ search: token, plan: "FREE" });

		expect(premium.items.map((i) => i.id)).toEqual([users[0]?.id]);
		expect(free.items.map((i) => i.id)).toEqual([users[1]?.id]);
	});

	it("isActive=false est un vrai filtre (pas ignoré comme une valeur falsy)", async () => {
		const { token, users } = await tokenUsers(2);
		await prismaTest.user.update({
			where: { id: users[0]?.id as string },
			data: { isActive: false },
		});

		const inactive = await adminUserService.listUsers({ search: token, isActive: false });
		const active = await adminUserService.listUsers({ search: token, isActive: true });
		const all = await adminUserService.listUsers({ search: token });

		expect(inactive.items.map((i) => i.id)).toEqual([users[0]?.id]);
		expect(active.items.map((i) => i.id)).toEqual([users[1]?.id]);
		expect(all.total).toBe(2);
	});

	it("expose compteurs de CV et de téléchargements, et la présence d'un profil", async () => {
		const user = await createTestUser();
		await createTestProfile(user.id, "Ada", "Lovelace");
		const template = await createTestTemplate();
		await createCV(user.id, template.id);
		await createCV(user.id, template.id);
		await prismaTest.downloadEvent.create({ data: { userId: user.id, variant: "WITH_LOGO" } });
		const bare = await createTestUser();

		const res = await adminUserService.listUsers({ search: user.email });
		const bareRes = await adminUserService.listUsers({ search: bare.email });

		expect(res.items[0]).toMatchObject({ cvCount: 2, downloadCount: 1, hasProfile: true });
		expect(bareRes.items[0]).toMatchObject({ cvCount: 0, downloadCount: 0, hasProfile: false });
	});

	it("ne renvoie jamais de secret dans la liste", async () => {
		const user = await createTestUser();

		const res = await adminUserService.listUsers({ search: user.email });

		expect(Object.keys(res.items[0] ?? {})).not.toContain("password");
		expect(Object.keys(res.items[0] ?? {})).toEqual(
			expect.arrayContaining(["id", "email", "plan", "role", "isActive", "createdAt"]),
		);
	});
});

describe("adminUserService — getUserDetail", () => {
	it("utilisateur inconnu → NotFound", async () => {
		await expect(adminUserService.getUserDetail("inconnu")).rejects.toBeInstanceOf(NotFoundError);
	});

	it("utilisateur sans activité : tout est vide", async () => {
		const user = await createTestUser();

		const d = await adminUserService.getUserDetail(user.id);

		expect(d).toMatchObject({
			id: user.id,
			email: user.email,
			cvCount: 0,
			downloadCount: 0,
			hasProfile: false,
			cvs: [],
			recentDownloads: [],
			recentAiEvents: [],
			purchaseHistory: [],
			recentCreditOrders: [],
		});
	});

	it("liste les CV avec le nom du modèle, du plus récemment modifié au plus ancien", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		const a = await createCV(user.id, template.id);
		const b = await createCV(user.id, template.id);
		await prismaTest.cV.update({ where: { id: a.id }, data: { updatedAt: day(10) } });
		await prismaTest.cV.update({ where: { id: b.id }, data: { updatedAt: day(5) } });

		const d = await adminUserService.getUserDetail(user.id);

		expect(d.cvs.map((c) => c.id)).toEqual([a.id, b.id]);
		expect(d.cvs[0]).toMatchObject({ templateId: template.id, templateName: template.name });
		expect(d.cvCount).toBe(2);
	});

	it("téléchargements : titre du CV, ou null si le CV n'existe plus, limités à 20", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		const cv = await createCV(user.id, template.id);
		await prismaTest.downloadEvent.create({
			data: { userId: user.id, variant: "WITH_LOGO", cvId: cv.id, templateId: template.id },
		});
		await prismaTest.downloadEvent.create({
			data: { userId: user.id, variant: "WITHOUT_LOGO", cvId: null },
		});
		for (let i = 0; i < 25; i++) {
			await prismaTest.downloadEvent.create({
				data: { userId: user.id, variant: "WITH_LOGO", createdAt: day(1) },
			});
		}

		const d = await adminUserService.getUserDetail(user.id);

		expect(d.recentDownloads).toHaveLength(20);
		expect(d.downloadCount).toBe(27);
		const withCv = d.recentDownloads.find((e) => e.cvId === cv.id);
		expect(withCv).toMatchObject({ cvTitle: cv.title, templateId: template.id });
		const without = d.recentDownloads.find((e) => e.variant === "WITHOUT_LOGO");
		expect(without).toMatchObject({ cvId: null, cvTitle: null });
	});

	it("événements IA : les plus récents d'abord, limités à 20", async () => {
		const user = await createTestUser();
		for (let i = 1; i <= 22; i++) {
			await prismaTest.aiEvent.create({
				data: { userId: user.id, feature: "REVIEW_CV", detail: `d${i}`, createdAt: day(i) },
			});
		}

		const d = await adminUserService.getUserDetail(user.id);

		expect(d.recentAiEvents).toHaveLength(20);
		expect(d.recentAiEvents[0]).toMatchObject({ feature: "REVIEW_CV", detail: "d22" });
		expect(d.recentAiEvents[19]?.detail).toBe("d3");
	});

	it("commandes : les 8 dernières, tous statuts, avec les montants remboursés", async () => {
		const user = await createTestUser();
		for (let i = 1; i <= 10; i++) {
			await prismaTest.order.create({
				data: {
					userId: user.id,
					status: i === 10 ? "REFUNDED" : "PAID",
					productLabel: `Pack ${i}`,
					amountCents: 100 * i,
					refundedAmountCents: i === 10 ? 1000 : 0,
					stripeSessionId: `cs_${uniq()}_${i}`,
					stripePriceId: "price_x",
					downloadCredits: i,
					freeDownloads: 1,
					creditsReclaimed: i === 10 ? 4 : 0,
					createdAt: day(i),
				},
			});
		}

		const d = await adminUserService.getUserDetail(user.id);

		expect(d.recentCreditOrders).toHaveLength(8);
		expect(d.recentCreditOrders[0]).toMatchObject({
			productLabel: "Pack 10",
			status: "REFUNDED",
			amountCents: 1000,
			refundedAmountCents: 1000,
			downloadCredits: 10,
			freeDownloads: 1,
			creditsReclaimed: 4,
		});
		expect(d.recentCreditOrders[7]?.productLabel).toBe("Pack 3");
	});

	it("historique d'achats : fusionne unlocks et cadeaux, trié du plus récent au plus ancien", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		await prismaTest.unlockedTemplate.create({
			data: { userId: user.id, templateId: template.id, method: "GIFT", unlockedAt: day(2) },
		});
		await prismaTest.downloadGrant.create({
			data: { userId: user.id, reason: "PROFILE_CREATED", amount: 1, createdAt: day(1) },
		});
		await prismaTest.downloadGrant.create({
			data: { userId: user.id, reason: "FIRST_CV_SAVED", amount: 2, createdAt: day(3) },
		});

		const d = await adminUserService.getUserDetail(user.id);

		expect(d.purchaseHistory.map((p) => p.kind)).toEqual(["FREE_GRANT", "TEMPLATE", "FREE_GRANT"]);
		expect(d.purchaseHistory[0]).toMatchObject({
			label: "Cadeau · 1er CV sauvé",
			amount: 2,
			amountLabel: "2 free DL",
		});
		expect(d.purchaseHistory[1]).toMatchObject({
			label: template.name,
			amount: null,
			templateId: template.id,
			method: "GIFT",
		});
	});

	it("cadeau à 0 : pas de libellé de montant", async () => {
		const user = await createTestUser();
		await prismaTest.downloadGrant.create({
			data: { userId: user.id, reason: "TEMPLATE_PURCHASED", amount: 0 },
		});

		const d = await adminUserService.getUserDetail(user.id);

		expect(d.purchaseHistory[0]).toMatchObject({
			label: "Cadeau · achat template",
			amount: 0,
			amountLabel: null,
		});
	});

	it("unlock sans cadeaux configurés : pas de libellé de montant", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		await prismaTest.unlockedTemplate.create({
			data: { userId: user.id, templateId: template.id, method: "CREDITS" },
		});

		const d = await adminUserService.getUserDetail(user.id);

		expect(d.purchaseHistory[0]?.amountLabel).toBeNull();
	});

	it("les cadeaux d'unlock ne sont pas listés comme cadeaux libres", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		await prismaTest.downloadGrant.create({
			data: { userId: user.id, reason: `TEMPLATE_UNLOCK:${template.id}`, amount: 1 },
		});
		await prismaTest.downloadGrant.create({
			data: { userId: user.id, reason: `TEMPLATE_UNLOCK_BULK:${template.id},autre`, amount: 1 },
		});

		const d = await adminUserService.getUserDetail(user.id);

		expect(d.purchaseHistory).toEqual([]);
	});

	it("raison de cadeau inconnue : affichée telle quelle", async () => {
		const user = await createTestUser();
		await prismaTest.downloadGrant.create({
			data: { userId: user.id, reason: "OPERATION_SPECIALE", amount: 3 },
		});

		const d = await adminUserService.getUserDetail(user.id);

		expect(d.purchaseHistory[0]?.label).toBe("OPERATION_SPECIALE");
	});

	it("profil présent → hasProfile", async () => {
		const user = await createTestUser();
		await createTestProfile(user.id, "Ada", "Lovelace");

		expect((await adminUserService.getUserDetail(user.id)).hasProfile).toBe(true);
	});

	it("n'expose pas le mot de passe", async () => {
		const user = await createTestUser();

		const d = await adminUserService.getUserDetail(user.id);

		expect(d).not.toHaveProperty("password");
	});
});

describe("adminUserService — updateUser", () => {
	async function premiumUser() {
		const user = await createTestUser();
		await prismaTest.user.update({
			where: { id: user.id },
			data: { plan: "PREMIUM", subscriptionEnd: new Date("2030-01-01T00:00:00.000Z") },
		});
		return user;
	}

	it("utilisateur inconnu → NotFound", async () => {
		await expect(
			adminUserService.updateUser("inconnu", { isActive: false }),
		).rejects.toBeInstanceOf(NotFoundError);
	});

	it("refuse des soldes négatifs sans rien modifier", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 4 } });

		await expect(adminUserService.updateUser(user.id, { downloadCredits: -1 })).rejects.toThrow(
			"downloadCredits doit être ≥ 0",
		);
		await expect(
			adminUserService.updateUser(user.id, { freeDownloadsRemaining: -1 }),
		).rejects.toThrow("freeDownloadsRemaining doit être ≥ 0");

		const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(after.downloadCredits).toBe(4);
		expect(await creditLogs(user.id)).toHaveLength(0);
	});

	it("accepte 0 comme solde valide", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 4 } });

		const res = await adminUserService.updateUser(user.id, { downloadCredits: 0 });

		expect(res.downloadCredits).toBe(0);
	});

	it("isActive seul : modifie le statut, sans journal ni autre champ", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 3 } });

		const res = await adminUserService.updateUser(user.id, { isActive: false });

		expect(res).toMatchObject({ id: user.id, isActive: false, downloadCredits: 3 });
		expect(await creditLogs(user.id)).toHaveLength(0);
	});

	it("journalise chaque changement de solde (avant, après, delta, auteur)", async () => {
		const user = await createTestUser();
		const admin = await createTestUser();
		await prismaTest.user.update({
			where: { id: user.id },
			data: { downloadCredits: 5, freeDownloadsRemaining: 2 },
		});

		await adminUserService.updateUser(
			user.id,
			{ downloadCredits: 8, freeDownloadsRemaining: 0 },
			admin.id,
		);

		const logs = await creditLogs(user.id);
		expect(logs).toHaveLength(2);
		expect(logs.find((l) => l.kind === "DOWNLOAD_CREDITS")).toMatchObject({
			reason: "ADMIN_SET",
			before: 5,
			after: 8,
			delta: 3,
			actorUserId: admin.id,
		});
		expect(logs.find((l) => l.kind === "FREE_DOWNLOADS")).toMatchObject({
			reason: "ADMIN_SET",
			before: 2,
			after: 0,
			delta: -2,
			actorUserId: admin.id,
		});
	});

	it("n'écrit pas de journal quand la valeur ne change pas, et l'auteur est null sans acteur", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({
			where: { id: user.id },
			data: { downloadCredits: 5, freeDownloadsRemaining: 2 },
		});

		await adminUserService.updateUser(user.id, { downloadCredits: 5, freeDownloadsRemaining: 2 });
		expect(await creditLogs(user.id)).toHaveLength(0);

		await adminUserService.updateUser(user.id, { downloadCredits: 6 });
		const logs = await creditLogs(user.id);
		expect(logs).toHaveLength(1);
		expect(logs[0]?.actorUserId).toBeNull();
	});

	it("passage à un plan premium : exige une date de fin", async () => {
		const user = await createTestUser();

		await expect(adminUserService.updateUser(user.id, { plan: "PREMIUM" })).rejects.toThrow(
			"Une date de fin d’abonnement est requise pour ce plan",
		);
		await expect(
			adminUserService.updateUser(user.id, { plan: "PREMIUM_PLUS_IA", subscriptionEnd: null }),
		).rejects.toBeInstanceOf(ValidationError);

		expect((await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } })).plan).toBe("FREE");
	});

	it("passage à premium avec une date de fin", async () => {
		const user = await createTestUser();
		const end = new Date("2031-05-05T00:00:00.000Z");

		const res = await adminUserService.updateUser(user.id, {
			plan: "PREMIUM_PLUS_IA",
			subscriptionEnd: end,
		});

		expect(res).toMatchObject({ plan: "PREMIUM_PLUS_IA", subscriptionEnd: end });
	});

	it("changement entre plans premium : garde la date de fin existante", async () => {
		const user = await premiumUser();

		const res = await adminUserService.updateUser(user.id, { plan: "PREMIUM_PLUS_IA" });

		expect(res.plan).toBe("PREMIUM_PLUS_IA");
		expect(res.subscriptionEnd?.toISOString()).toBe("2030-01-01T00:00:00.000Z");
	});

	it("modifier un autre champ d'un utilisateur premium ne redemande pas de date", async () => {
		const user = await premiumUser();

		await expect(adminUserService.updateUser(user.id, { isActive: false })).resolves.toMatchObject({
			isActive: false,
		});
	});

	it("retirer la date de fin d'un utilisateur premium est refusé", async () => {
		const user = await premiumUser();

		await expect(adminUserService.updateUser(user.id, { subscriptionEnd: null })).rejects.toThrow(
			"date de fin",
		);
	});

	it("repasse en FREE : efface la date de fin sauf si une date est fournie explicitement", async () => {
		const a = await premiumUser();
		const b = await premiumUser();
		const explicit = new Date("2032-02-02T00:00:00.000Z");

		const cleared = await adminUserService.updateUser(a.id, { plan: "FREE" });
		const kept = await adminUserService.updateUser(b.id, {
			plan: "FREE",
			subscriptionEnd: explicit,
		});

		expect(cleared.subscriptionEnd).toBeNull();
		expect(kept.subscriptionEnd).toEqual(explicit);
	});

	it("définir une date de fin sur un plan gratuit reste possible", async () => {
		const user = await createTestUser();
		const end = new Date("2030-03-03T00:00:00.000Z");

		const res = await adminUserService.updateUser(user.id, { subscriptionEnd: end });

		expect(res).toMatchObject({ plan: "FREE", subscriptionEnd: end });
	});

	it("une validation qui échoue n'écrit ni utilisateur ni journal (atomicité)", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({ where: { id: user.id }, data: { downloadCredits: 1 } });

		await expect(
			adminUserService.updateUser(user.id, { downloadCredits: 9, plan: "PREMIUM" }),
		).rejects.toBeInstanceOf(ValidationError);

		expect(
			(await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } })).downloadCredits,
		).toBe(1);
		expect(await creditLogs(user.id)).toHaveLength(0);
	});
});

describe("adminUserService — softResetUser", () => {
	it("remet soldes et compteur IA à zéro et journalise avec l'auteur", async () => {
		const user = await createTestUser();
		const admin = await createTestUser();
		const before = new Date("2024-01-01T00:00:00.000Z");
		await prismaTest.user.update({
			where: { id: user.id },
			data: {
				downloadCredits: 7,
				freeDownloadsRemaining: 3,
				iaRequestsUsed: 5,
				lastIaReset: before,
			},
		});

		const res = await adminUserService.softResetUser(user.id, admin.id);

		expect(res).toMatchObject({
			id: user.id,
			downloadCredits: 0,
			freeDownloadsRemaining: 0,
			iaRequestsUsed: 0,
		});
		expect(res.lastIaReset.getTime()).toBeGreaterThan(before.getTime());
		const logs = await creditLogs(user.id);
		expect(logs.find((l) => l.kind === "DOWNLOAD_CREDITS")).toMatchObject({
			reason: "ADMIN_SOFT_RESET",
			before: 7,
			after: 0,
			delta: -7,
			actorUserId: admin.id,
		});
		expect(logs.find((l) => l.kind === "FREE_DOWNLOADS")).toMatchObject({
			reason: "ADMIN_SOFT_RESET",
			before: 3,
			after: 0,
			delta: -3,
		});
	});

	it("ne journalise que le solde non nul", async () => {
		const user = await createTestUser();
		await prismaTest.user.update({
			where: { id: user.id },
			data: { downloadCredits: 2, freeDownloadsRemaining: 0 },
		});

		await adminUserService.softResetUser(user.id);

		const logs = await creditLogs(user.id);
		expect(logs.map((l) => l.kind)).toEqual(["DOWNLOAD_CREDITS"]);
		expect(logs[0]?.actorUserId).toBeNull();
	});

	it("ne touche ni au plan, ni au compte, ni aux CV", async () => {
		const user = await createTestUser();
		const template = await createTestTemplate();
		const cv = await createCV(user.id, template.id);
		await prismaTest.user.update({
			where: { id: user.id },
			data: { plan: "PREMIUM", subscriptionEnd: new Date("2030-01-01"), downloadCredits: 4 },
		});

		await adminUserService.softResetUser(user.id);

		const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
		expect(after).toMatchObject({ plan: "PREMIUM", isActive: true, email: user.email });
		expect(await prismaTest.cV.findUnique({ where: { id: cv.id } })).not.toBeNull();
	});
});
