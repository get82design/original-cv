import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prismaTest } from "../../../lib/prismaTest";
import {
	DELETE_ACCOUNT_CONFIRMATION,
	userService,
} from "../../../src/services/user/userService";
import { NotFoundError, ValidationError } from "../../../src/services/errors";
import * as stripeClient from "../../../src/services/billing/stripeClient";
import * as previewStorage from "../../../src/services/storage/previewStorage";
import { createTestUser } from "../../utils/create-test-user";
import { createTestProfile } from "../../utils/create-test-profile";
import { createTestTemplate } from "../../utils/create-test-template";
import { createCV } from "../../utils/create-test-cv-full-flow";

describe("userService.deleteAccount", () => {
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

	it("rejects when confirmation is not SUPPRIMER", async () => {
		const user = await createTestUser();
		await expect(userService.deleteAccount(user.id, "supprimer")).rejects.toBeInstanceOf(
			ValidationError,
		);
		await expect(userService.deleteAccount(user.id, "")).rejects.toBeInstanceOf(ValidationError);

		const stillThere = await prismaTest.user.findUnique({ where: { id: user.id } });
		expect(stillThere).not.toBeNull();
	});

	it("deletes user, profile, CV and reset tokens ; anonymizes AI events", async () => {
		const user = await createTestUser();
		await createTestProfile(user.id, "Ada", "Lovelace");
		const template = await createTestTemplate();
		const cv = await createCV(user.id, template.id);
		await prismaTest.cV.update({
			where: { id: cv.id },
			data: {
				previewUrl: "/uploads/cv-previews/fake-with.jpg",
				previewUrlClean: "/uploads/cv-previews/fake-clean.jpg",
			},
		});

		await prismaTest.passwordResetToken.create({
			data: {
				email: user.email,
				tokenHash: `hash-${user.id}`,
				expiresAt: new Date(Date.now() + 3600_000),
			},
		});

		const aiEvent = await prismaTest.aiEvent.create({
			data: {
				userId: user.id,
				feature: "COVER_LETTER",
			},
		});

		const result = await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);
		expect(result).toEqual({ ok: true });

		expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toBeNull();
		expect(await prismaTest.profile.findFirst({ where: { userId: user.id } })).toBeNull();
		expect(await prismaTest.cV.findUnique({ where: { id: cv.id } })).toBeNull();
		expect(
			await prismaTest.passwordResetToken.findFirst({ where: { email: user.email } }),
		).toBeNull();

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

		await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);
		expect(deleteStripeCustomer).toHaveBeenCalledWith("cus_rgpd");
		expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toBeNull();

		const other = await createTestUser();
		await prismaTest.user.update({ where: { id: other.id }, data: { customerId: "cus_ko" } });
		deleteStripeCustomer.mockRejectedValueOnce(new Error("stripe down"));
		vi.spyOn(console, "error").mockImplementation(() => {});

		await userService.deleteAccount(other.id, DELETE_ACCOUNT_CONFIRMATION);
		expect(await prismaTest.user.findUnique({ where: { id: other.id } })).toBeNull();
	});

	it("si le stockage échoue, le compte n'est pas supprimé (réessai possible, pas d'orphelins)", async () => {
		const user = await createTestUser();
		deleteByPrefix.mockRejectedValueOnce(new Error("R2 indisponible"));

		await expect(
			userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION),
		).rejects.toThrow("R2 indisponible");
		expect(await prismaTest.user.findUnique({ where: { id: user.id } })).not.toBeNull();

		await userService.deleteAccount(user.id, DELETE_ACCOUNT_CONFIRMATION);
		expect(await prismaTest.user.findUnique({ where: { id: user.id } })).toBeNull();
	});

	it("rejects unknown user", async () => {
		await expect(
			userService.deleteAccount("missing-id", DELETE_ACCOUNT_CONFIRMATION),
		).rejects.toBeInstanceOf(NotFoundError);
	});
});
