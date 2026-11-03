import { describe, expect, it } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import { NotFoundError } from "../../../src/services/errors";
import {
	exportUserData,
	USER_DATA_EXPORT_VERSION,
} from "../../../src/services/user/exportUserData";
import { createCV } from "../../utils/create-test-cv-full-flow";
import { createTestProfile } from "../../utils/create-test-profile";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

const uniq = () => `${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
const day = (n: number) => new Date(Date.UTC(2025, 0, n));

async function addOrder(userId: string | null, over: Record<string, unknown> = {}) {
	return prismaTest.order.create({
		data: {
			userId,
			status: "PAID",
			productLabel: "Pack 10",
			amountCents: 999,
			stripeSessionId: `cs_${uniq()}`,
			stripePaymentIntentId: `pi_${uniq()}`,
			stripePriceId: "price_secret",
			...over,
		},
	});
}

describe("exportUserData", () => {
	it("utilisateur inconnu → NotFound", async () => {
		await expect(exportUserData("inconnu")).rejects.toBeInstanceOf(NotFoundError);
	});

	describe("enveloppe", () => {
		it("version du format et date d'export ISO récente", async () => {
			const user = await createTestUser();
			const before = Date.now();

			const data = await exportUserData(user.id);

			expect(data.exportVersion).toBe(USER_DATA_EXPORT_VERSION);
			expect(USER_DATA_EXPORT_VERSION).toBe(1);
			expect(new Date(data.exportedAt).toISOString()).toBe(data.exportedAt);
			expect(new Date(data.exportedAt).getTime()).toBeGreaterThanOrEqual(before);
		});

		it("compte sans activité : listes vides et profil null", async () => {
			const user = await createTestUser();

			const data = await exportUserData(user.id);

			expect(data.profile).toBeNull();
			for (const key of [
				"cvs",
				"unlockedTemplates",
				"orders",
				"creditSpends",
				"downloadGrants",
				"aiEvents",
				"aiResults",
				"downloads",
			] as const) {
				expect(data[key], key).toEqual([]);
			}
		});
	});

	describe("compte", () => {
		it("n'expose que les champs prévus, jamais de secret ni d'identifiant interne", async () => {
			const user = await createTestUser();

			const data = await exportUserData(user.id);

			expect(Object.keys(data.account).sort()).toEqual(
				[
					"createdAt",
					"downloadCredits",
					"email",
					"extraStorageSlots",
					"freeDownloadsRemaining",
					"iaRequestsUsed",
					"image",
					"lastLoginAt",
					"maxCvs",
					"name",
					"plan",
					"subscriptionEnd",
				].sort(),
			);
			expect(data.account).not.toHaveProperty("password");
			expect(data.account).not.toHaveProperty("id");
			expect(data.account).not.toHaveProperty("role");
			expect(data.account.email).toBe(user.email);
		});

		it("reflète les soldes et l'abonnement", async () => {
			const user = await createTestUser();
			const end = new Date("2030-01-01T00:00:00.000Z");
			await prismaTest.user.update({
				where: { id: user.id },
				data: {
					plan: "PREMIUM",
					subscriptionEnd: end,
					downloadCredits: 4,
					freeDownloadsRemaining: 2,
					iaRequestsUsed: 7,
				},
			});

			const { account } = await exportUserData(user.id);

			expect(account).toMatchObject({
				plan: "PREMIUM",
				subscriptionEnd: end,
				downloadCredits: 4,
				freeDownloadsRemaining: 2,
				iaRequestsUsed: 7,
			});
		});
	});

	describe("profil et CV", () => {
		it("inclut le profil complet", async () => {
			const user = await createTestUser();
			await createTestProfile(user.id, "Ada", "Lovelace");

			const data = await exportUserData(user.id);

			expect(data.profile).toMatchObject({ firstName: "Ada", lastName: "Lovelace" });
		});

		it("CV : du plus ancien au plus récent, avec le nom du modèle", async () => {
			const user = await createTestUser();
			const t1 = await createTestTemplate("Alpha");
			const t2 = await createTestTemplate("Beta");
			const recent = await createCV(user.id, t2.id);
			const old = await createCV(user.id, t1.id);
			await prismaTest.cV.update({ where: { id: recent.id }, data: { createdAt: day(5) } });
			await prismaTest.cV.update({ where: { id: old.id }, data: { createdAt: day(1) } });

			const data = await exportUserData(user.id);

			expect(data.cvs.map((c) => c.id)).toEqual([old.id, recent.id]);
			expect(data.cvs.map((c) => c.templateName)).toEqual([t1.name, t2.name]);
		});

		it("plusieurs CV sur le même modèle : un seul nom résolu pour tous", async () => {
			const user = await createTestUser();
			const template = await createTestTemplate();
			await createCV(user.id, template.id);
			await createCV(user.id, template.id);

			const data = await exportUserData(user.id);

			expect(data.cvs).toHaveLength(2);
			expect(data.cvs.every((c) => c.templateName === template.name)).toBe(true);
		});

		it("expose l'URL du dernier PDF généré de chaque CV", async () => {
			const user = await createTestUser();
			const template = await createTestTemplate();
			const cv = await createCV(user.id, template.id);
			await prismaTest.cV.update({ where: { id: cv.id }, data: { pdfUrl: "/uploads/x.pdf" } });

			const data = await exportUserData(user.id);

			expect(data.cvs[0]?.pdfUrl).toBe("/uploads/x.pdf");
		});
	});

	describe("achats et historique", () => {
		it("modèles débloqués : nom du modèle, date et méthode, sans identifiants", async () => {
			const user = await createTestUser();
			const template = await createTestTemplate();
			await prismaTest.unlockedTemplate.create({
				data: { userId: user.id, templateId: template.id, method: "GIFT", unlockedAt: day(3) },
			});

			const data = await exportUserData(user.id);

			expect(data.unlockedTemplates).toEqual([
				{ template: template.name, unlockedAt: day(3), method: "GIFT" },
			]);
		});

		it("commandes : ordre chronologique, sans aucun identifiant Stripe", async () => {
			const user = await createTestUser();
			await addOrder(user.id, { productLabel: "Récente", createdAt: day(9) });
			await addOrder(user.id, {
				productLabel: "Ancienne",
				createdAt: day(2),
				status: "REFUNDED",
				refundedAmountCents: 999,
				refundedAt: day(3),
				paidAt: day(2),
				downloadCredits: 3,
				freeDownloads: 1,
				cvSlots: 0,
			});

			const data = await exportUserData(user.id);

			expect(data.orders.map((o) => o.productLabel)).toEqual(["Ancienne", "Récente"]);
			expect(data.orders[0]).toMatchObject({
				status: "REFUNDED",
				amountCents: 999,
				currency: "eur",
				refundedAmountCents: 999,
				downloadCredits: 3,
				freeDownloads: 1,
			});
			const serialized = JSON.stringify(data.orders);
			expect(serialized).not.toContain("cs_");
			expect(serialized).not.toContain("pi_");
			expect(serialized).not.toContain("price_secret");
			expect(Object.keys(data.orders[0] ?? {})).not.toEqual(
				expect.arrayContaining(["stripeSessionId"]),
			);
		});

		it("dépenses de crédits : ordre chronologique et champs prévus", async () => {
			const user = await createTestUser();
			await prismaTest.creditSpend.create({
				data: {
					userId: user.id,
					kind: "CV_SLOT",
					method: "PAID",
					creditsSpent: 2,
					label: "Emplacement CV",
					createdAt: day(8),
				},
			});
			await prismaTest.creditSpend.create({
				data: {
					userId: user.id,
					kind: "TEMPLATE_UNLOCK",
					method: "FREE",
					creditsSpent: 1,
					label: "Modèle",
					templateId: "t-secret",
					createdAt: day(2),
				},
			});

			const data = await exportUserData(user.id);

			expect(data.creditSpends.map((s) => s.label)).toEqual(["Modèle", "Emplacement CV"]);
			expect(data.creditSpends[0]).toEqual({
				kind: "TEMPLATE_UNLOCK",
				method: "FREE",
				creditsSpent: 1,
				label: "Modèle",
				createdAt: day(2),
			});
		});

		it("cadeaux de téléchargements : raison, quantité et date", async () => {
			const user = await createTestUser();
			await prismaTest.downloadGrant.create({
				data: { userId: user.id, reason: "FIRST_CV_SAVED", amount: 2, createdAt: day(4) },
			});

			const data = await exportUserData(user.id);

			expect(data.downloadGrants).toEqual([
				{ reason: "FIRST_CV_SAVED", amount: 2, createdAt: day(4) },
			]);
		});

		it("téléchargements : ordre chronologique, sans identifiant de modèle ni de couleur", async () => {
			const user = await createTestUser();
			await prismaTest.downloadEvent.create({
				data: {
					userId: user.id,
					variant: "WITHOUT_LOGO",
					createdAt: day(6),
					primaryColorName: "Bleu",
				},
			});
			await prismaTest.downloadEvent.create({
				data: { userId: user.id, variant: "WITH_LOGO", createdAt: day(1), templateId: "t-1" },
			});

			const data = await exportUserData(user.id);

			expect(data.downloads.map((d) => d.variant)).toEqual(["WITH_LOGO", "WITHOUT_LOGO"]);
			expect(Object.keys(data.downloads[0] ?? {}).sort()).toEqual(["createdAt", "cvId", "variant"]);
		});
	});

	describe("IA", () => {
		it("événements IA : ordre chronologique et crédits dépensés", async () => {
			const user = await createTestUser();
			await prismaTest.aiEvent.create({
				data: {
					userId: user.id,
					feature: "REWRITE_SECTION",
					detail: "Expérience",
					creditsSpent: 1,
					createdAt: day(7),
				},
			});
			await prismaTest.aiEvent.create({
				data: { userId: user.id, feature: "IMPORT_CV", createdAt: day(2) },
			});

			const data = await exportUserData(user.id);

			expect(data.aiEvents.map((e) => e.feature)).toEqual(["IMPORT_CV", "REWRITE_SECTION"]);
			expect(data.aiEvents[0]).toEqual({
				feature: "IMPORT_CV",
				detail: null,
				creditsSpent: null,
				createdAt: day(2),
			});
			expect(data.aiEvents[1]).toMatchObject({ detail: "Expérience", creditsSpent: 1 });
		});

		it("résultats IA : charge utile complète, date d'application et lien vers le CV", async () => {
			const user = await createTestUser();
			const template = await createTestTemplate();
			const cv = await createCV(user.id, template.id);
			await prismaTest.aiResult.create({
				data: {
					userId: user.id,
					cvId: cv.id,
					feature: "REWRITE_SECTION",
					title: "Réécriture",
					payload: { text: "Nouveau texte" },
					appliedAt: day(5),
					createdAt: day(4),
				},
			});
			await prismaTest.aiResult.create({
				data: {
					userId: user.id,
					feature: "REVIEW_CV",
					title: "Avis",
					payload: {},
					createdAt: day(1),
				},
			});

			const data = await exportUserData(user.id);

			expect(data.aiResults.map((r) => r.title)).toEqual(["Avis", "Réécriture"]);
			expect(data.aiResults[0]).toMatchObject({ cvId: null, appliedAt: null });
			expect(data.aiResults[1]).toMatchObject({
				cvId: cv.id,
				payload: { text: "Nouveau texte" },
				appliedAt: day(5),
			});
		});
	});

	describe("isolation entre utilisateurs", () => {
		it("n'inclut aucune donnée d'un autre compte, quelle que soit la table", async () => {
			const user = await createTestUser();
			const other = await createTestUser();
			const template = await createTestTemplate();
			await createTestProfile(other.id, "Autre", "Personne");
			await createCV(other.id, template.id);
			await prismaTest.unlockedTemplate.create({
				data: { userId: other.id, templateId: template.id, method: "GIFT" },
			});
			await addOrder(other.id);
			await prismaTest.creditSpend.create({
				data: { userId: other.id, kind: "CV_SLOT", method: "PAID", creditsSpent: 1, label: "x" },
			});
			await prismaTest.downloadGrant.create({
				data: { userId: other.id, reason: "PROFILE_CREATED" },
			});
			await prismaTest.aiEvent.create({ data: { userId: other.id, feature: "REVIEW_CV" } });
			await prismaTest.aiResult.create({
				data: { userId: other.id, feature: "REVIEW_CV", title: "secret", payload: {} },
			});
			await prismaTest.downloadEvent.create({ data: { userId: other.id, variant: "WITH_LOGO" } });

			const data = await exportUserData(user.id);

			expect(data.profile).toBeNull();
			expect(data.cvs).toEqual([]);
			expect(data.unlockedTemplates).toEqual([]);
			expect(data.orders).toEqual([]);
			expect(data.creditSpends).toEqual([]);
			expect(data.downloadGrants).toEqual([]);
			expect(data.aiEvents).toEqual([]);
			expect(data.aiResults).toEqual([]);
			expect(data.downloads).toEqual([]);
			expect(JSON.stringify(data)).not.toContain(other.email);
		});

		it("une commande invité (sans compte) n'est rattachée à personne", async () => {
			const user = await createTestUser();
			await addOrder(null, { kind: "GUEST_PDF", productLabel: "Invité" });

			const data = await exportUserData(user.id);

			expect(data.orders).toEqual([]);
		});
	});

	it("est sérialisable en JSON sans perte de structure", async () => {
		const user = await createTestUser();
		await createTestProfile(user.id, "Ada", "Lovelace");
		await prismaTest.downloadGrant.create({ data: { userId: user.id, reason: "PROFILE_CREATED" } });

		const data = await exportUserData(user.id);
		const roundTrip = JSON.parse(JSON.stringify(data));

		expect(Object.keys(roundTrip).sort()).toEqual(Object.keys(data).sort());
		expect(roundTrip.account.email).toBe(user.email);
	});
});
