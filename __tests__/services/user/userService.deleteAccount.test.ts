import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import * as stripeClient from "../../../src/services/billing/stripeClient";
import { ConflictError, NotFoundError, ValidationError } from "../../../src/services/errors";
import * as previewStorage from "../../../src/services/storage/previewStorage";
import {
	ACCOUNT_GRACE_DAYS,
	DAY_MS,
	DELETE_ACCOUNT_CONFIRMATION,
} from "../../../src/services/user/deleteAccount.constants";
import { userService } from "../../../src/services/user/userService";
import { createCV } from "../../utils/create-test-cv-full-flow";
import { createTestProfile } from "../../utils/create-test-profile";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

describe("suppression de compte (soft-delete + purge)", () => {
	const deleteIfManaged = vi.fn().mockResolvedValue(undefined);
	const deleteByPrefix = vi.fn().mockResolvedValue(undefined);
	const deleteStripeCustomer = vi.fn().mockResolvedValue({ deleted: true });

	beforeEach(() => {
		deleteIfManaged.mockClear();
		deleteByPrefix.mockReset().mockResolvedValue(undefined);
		deleteStripeCustomer.mockReset().mockResolvedValue({ deleted: true });
		vi.spyOn(previewStorage, "getPreviewStorage").mockReturnValue({
			put: vi.fn(async () => ({ publicUrl: "/uploads/cv-previews/x.jpg" })),
			deleteIfManaged,
			deleteByPrefix,
		});
		vi.spyOn(stripeClient, "getStripe").mockReturnValue({
			customers: { del: deleteStripeCustomer },
		} as never);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("deleteAccount (demande)", () => {
		it("rejects when confirmation is not SUPPRIMER", async () => {
			const user = await createTestUser();
			await expect(userService.deleteAccount(user.id, "supprimer")).rejects.toBeInstanceOf(
				ValidationError,
			);
			await expect(userService.deleteAccount(user.id, "")).rejects.toBeInstanceOf(ValidationError);

			const untouched = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
			expect(untouched.deletedAt).toBeNull();
		});

		it("rejects unknown user", async () => {
			await expect(
				userService.deleteAccount("missing-id", DELETE_ACCOUNT_CONFIRMATION),
			).rejects.toBeInstanceOf(NotFoundError);
		});

		it("pose deletedAt, annonce la date de purge à J+30 et ne supprime encore rien", async () => {
			const user = await createTestUser();
			await createTestProfile(user.id, "Ada", "Lovelace");
			const template = await createTestTemplate();
			const cv = await createCV(user.id, template.id);

			const result = await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);

			const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
			expect(after.deletedAt).toBeInstanceOf(Date);
			expect(result.purgeAt.getTime()).toBe(
				(after.deletedAt as Date).getTime() + ACCOUNT_GRACE_DAYS * DAY_MS,
			);
			expect(await prismaTest.cV.findUnique({ where: { id: cv.id } })).not.toBeNull();
			expect(await prismaTest.profile.findFirst({ where: { userId: user.id } })).not.toBeNull();
			expect(deleteByPrefix).not.toHaveBeenCalled();
			expect(deleteStripeCustomer).not.toHaveBeenCalled();
		});

		it("est idempotent : une 2e demande ne repousse pas l'échéance", async () => {
			const user = await createTestUser();
			const first = new Date(Date.now() - 5 * DAY_MS);
			await prismaTest.user.update({ where: { id: user.id }, data: { deletedAt: first } });

			const result = await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);

			const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
			expect(after.deletedAt?.getTime()).toBe(first.getTime());
			expect(result.purgeAt.getTime()).toBe(first.getTime() + ACCOUNT_GRACE_DAYS * DAY_MS);
		});
	});

	describe("événements anonymes (stats admin)", () => {
		const types = async () =>
			(await prismaTest.accountDeletionEvent.findMany({ orderBy: { createdAt: "asc" } })).map(
				(e) => e.type,
			);

		it("demande → REQUESTED, une seule fois même si répétée ou simultanée", async () => {
			const user = await createTestUser();
			await Promise.all([
				userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION),
				userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION),
			]);
			await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);

			expect(await types()).toEqual(["REQUESTED"]);
		});

		it("confirmation invalide → aucun événement", async () => {
			const user = await createTestUser();
			await expect(userService.deleteAccount(user.id, "non")).rejects.toBeInstanceOf(
				ValidationError,
			);
			expect(await types()).toEqual([]);
		});

		it("réactivation → RESTORED ; sur un compte actif, aucun événement", async () => {
			const user = await createTestUser();
			await userService.restoreAccount(user.id);
			expect(await types()).toEqual([]);

			await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);
			await userService.restoreAccount(user.id);
			await userService.restoreAccount(user.id);
			expect(await types()).toEqual(["REQUESTED", "RESTORED"]);
		});

		it("purge → PURGED, sans identifiant : l'événement survit au compte", async () => {
			const user = await createTestUser();
			await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);
			await userService.purgeAccount(user.id);

			expect(await types()).toEqual(["REQUESTED", "PURGED"]);
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toBeNull();
		});

		it("purge en échec (stockage) → pas de PURGED", async () => {
			const user = await createTestUser();
			deleteByPrefix.mockRejectedValueOnce(new Error("R2 indisponible"));
			await expect(userService.purgeAccount(user.id)).rejects.toThrow("R2 indisponible");
			expect(await types()).toEqual([]);
		});
	});

	describe("restoreAccount (réactivation)", () => {
		it("annule la suppression en attente", async () => {
			const user = await createTestUser();
			await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);

			const result = await userService.restoreAccount(user.id);

			expect(result.restored).toBe(true);
			const after = await prismaTest.user.findUniqueOrThrow({ where: { id: user.id } });
			expect(after.deletedAt).toBeNull();
		});

		it("est sans effet sur un compte actif", async () => {
			const user = await createTestUser();
			expect(await userService.restoreAccount(user.id)).toEqual({ ok: true, restored: false });
		});

		it("rejects unknown user", async () => {
			await expect(userService.restoreAccount("missing-id")).rejects.toBeInstanceOf(NotFoundError);
		});
	});

	describe("purgeAccount (suppression définitive)", () => {
		it("garde les rétractations sans compte : closes anonymisées, à traiter gardées jusqu'à clôture", async () => {
			const user = await createTestUser();
			const base = { userId: user.id, firstName: "Ada", lastName: "L", email: "ada@test.local" };
			await prismaTest.withdrawalRequest.createMany({
				data: [
					{ ...base, idempotencyKey: "k-closed", status: "PROCESSED", purchaseReference: "r" },
					{ ...base, idempotencyKey: "k-pending" },
				],
			});

			await userService.purgeAccount(user.id);

			const rows = await prismaTest.withdrawalRequest.findMany({
				orderBy: { idempotencyKey: "asc" },
			});
			expect(rows).toHaveLength(2);
			expect(rows[0]).toMatchObject({
				userId: null,
				firstName: null,
				lastName: null,
				email: null,
				purchaseReference: null,
				status: "PROCESSED",
			});
			expect(rows[1]).toMatchObject({
				userId: null,
				email: "ada@test.local",
				eraseContactOnClose: true,
			});
		});

		it("deletes user, profile, CV and reset tokens ; anonymizes AI events", async () => {
			const user = await createTestUser();
			await createTestProfile(user.id, "Ada", "Lovelace");
			const template = await createTestTemplate();
			const cv = await createCV(user.id, template.id);

			await prismaTest.passwordResetToken.create({
				data: {
					email: user.email,
					tokenHash: `hash-${user.id}`,
					expiresAt: new Date(Date.now() + 3600_000),
				},
			});
			const aiEvent = await prismaTest.aiEvent.create({
				data: { userId: user.id, feature: "COVER_LETTER" },
			});
			await prismaTest.aiResult.create({
				data: {
					userId: user.id,
					cvId: cv.id,
					feature: "COVER_LETTER",
					title: "Lettre de motivation",
					payload: { letter: "Madame, Monsieur…" },
				},
			});

			const result = await userService.purgeAccount(user.id);
			expect(result).toEqual({ ok: true });

			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toBeNull();
			expect(await prismaTest.profile.findFirst({ where: { userId: user.id } })).toBeNull();
			expect(await prismaTest.cV.findUnique({ where: { id: cv.id } })).toBeNull();
			expect(
				await prismaTest.passwordResetToken.findFirst({ where: { email: user.email } }),
			).toBeNull();

			// Sorties IA = données issues du CV : supprimées avec le compte.
			expect(await prismaTest.aiResult.count()).toBe(0);

			const refreshedEvent = await prismaTest.aiEvent.findUniqueOrThrow({
				where: { id: aiEvent.id },
			});
			expect(refreshedEvent.userId).toBeNull();

			// Tout le dossier utilisateur : aperçus + toutes les versions de PDF.
			expect(deleteByPrefix).toHaveBeenCalledWith(`${user.id}/`);
			expect(deleteStripeCustomer).not.toHaveBeenCalled();
		});

		it("supprime le client Stripe, sans bloquer si Stripe échoue", async () => {
			const user = await createTestUser();
			await prismaTest.user.update({ where: { id: user.id }, data: { customerId: "cus_rgpd" } });

			await userService.purgeAccount(user.id);
			expect(deleteStripeCustomer).toHaveBeenCalledWith("cus_rgpd");
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toBeNull();

			const other = await createTestUser();
			await prismaTest.user.update({ where: { id: other.id }, data: { customerId: "cus_ko" } });
			deleteStripeCustomer.mockRejectedValueOnce(new Error("stripe down"));
			vi.spyOn(console, "error").mockImplementation(() => {});

			await userService.purgeAccount(other.id);
			expect(await prismaTest.user.findUnique({ where: { id: other.id } })).toBeNull();
		});

		it("si le stockage échoue, le compte n'est pas supprimé (réessai possible, pas d'orphelins)", async () => {
			const user = await createTestUser();
			deleteByPrefix.mockRejectedValueOnce(new Error("R2 indisponible"));

			await expect(userService.purgeAccount(user.id)).rejects.toThrow("R2 indisponible");
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).not.toBeNull();

			await userService.purgeAccount(user.id);
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toBeNull();
		});

		it("rejects unknown user", async () => {
			await expect(userService.purgeAccount("missing-id")).rejects.toBeInstanceOf(NotFoundError);
		});
	});

	describe("purgeExpiredAccounts (CRON)", () => {
		it("purge uniquement les comptes dont le délai de grâce est écoulé", async () => {
			const expired = await createTestUser();
			const inGrace = await createTestUser();
			const active = await createTestUser();
			await prismaTest.user.update({
				where: { id: expired.id },
				data: { deletedAt: daysAgo(ACCOUNT_GRACE_DAYS + 1) },
			});
			await prismaTest.user.update({
				where: { id: inGrace.id },
				data: { deletedAt: daysAgo(ACCOUNT_GRACE_DAYS - 1) },
			});

			const result = await userService.purgeExpiredAccounts();

			expect(result).toEqual({ purged: 1, failed: 0 });
			expect(await prismaTest.user.findUnique({ where: { id: expired.id } })).toBeNull();
			expect(await prismaTest.user.findUnique({ where: { id: inGrace.id } })).not.toBeNull();
			expect(await prismaTest.user.findUnique({ where: { id: active.id } })).not.toBeNull();
		});

		it("un compte réactivé n'est jamais purgé", async () => {
			const user = await createTestUser();
			await prismaTest.user.update({
				where: { id: user.id },
				data: { deletedAt: daysAgo(ACCOUNT_GRACE_DAYS + 5) },
			});
			await userService.restoreAccount(user.id);

			expect(await userService.purgeExpiredAccounts()).toEqual({ purged: 0, failed: 0 });
			expect(await prismaTest.user.findUnique({ where: { id: user.id } })).not.toBeNull();
		});

		it("un échec n'empêche pas les autres purges et sera retenté", async () => {
			const ko = await createTestUser();
			const ok = await createTestUser();
			const old = daysAgo(ACCOUNT_GRACE_DAYS + 1);
			await prismaTest.user.update({ where: { id: ko.id }, data: { deletedAt: old } });
			await prismaTest.user.update({ where: { id: ok.id }, data: { deletedAt: old } });
			vi.spyOn(console, "error").mockImplementation(() => {});
			deleteByPrefix.mockImplementation(async (prefix: string) => {
				if (prefix === `${ko.id}/`) throw new Error("R2 indisponible");
			});

			expect(await userService.purgeExpiredAccounts()).toEqual({ purged: 1, failed: 1 });
			expect(await prismaTest.user.findUnique({ where: { id: ko.id } })).not.toBeNull();
			expect(await prismaTest.user.findUnique({ where: { id: ok.id } })).toBeNull();

			deleteByPrefix.mockResolvedValue(undefined);
			expect(await userService.purgeExpiredAccounts()).toEqual({ purged: 1, failed: 0 });
			expect(await prismaTest.user.findUnique({ where: { id: ko.id } })).toBeNull();
		});
	});

	describe("register pendant la grâce", () => {
		it("refuse l'email d'un compte en suppression et indique comment le réactiver", async () => {
			const user = await createTestUser();
			await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);

			await expect(
				userService.register({ email: user.email, password: "Password123!" }),
			).rejects.toSatisfy(
				(err: unknown) => err instanceof ConflictError && /réactiver/.test((err as Error).message),
			);
		});
	});
});
