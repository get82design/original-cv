import type { NextApiRequest, NextApiResponse } from "next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../pages/api/cron/purge-deleted-accounts";
import { userService } from "../../src/services/user/userService";

function mockRes() {
	const res = {
		statusCode: 0,
		body: undefined as unknown,
		setHeader: vi.fn(),
		status(code: number) {
			res.statusCode = code;
			return res;
		},
		json(payload: unknown) {
			res.body = payload;
			return res;
		},
	};
	return res;
}

function call(method: string, authorization?: string) {
	const res = mockRes();
	const req = { method, headers: authorization ? { authorization } : {} } as NextApiRequest;
	return handler(req, res as unknown as NextApiResponse).then(() => res);
}

describe("GET /api/cron/purge-deleted-accounts", () => {
	const purge = vi.spyOn(userService, "purgeExpiredAccounts");
	const previousSecret = process.env.CRON_SECRET;

	beforeEach(() => {
		purge.mockReset().mockResolvedValue({ purged: 2, failed: 0 });
		process.env.CRON_SECRET = "s3cret";
	});

	afterEach(() => {
		if (previousSecret === undefined) delete process.env.CRON_SECRET;
		else process.env.CRON_SECRET = previousSecret;
	});

	it("refuse sans en-tête Authorization", async () => {
		const res = await call("GET");
		expect(res.statusCode).toBe(401);
		expect(purge).not.toHaveBeenCalled();
	});

	it("refuse un mauvais secret", async () => {
		const res = await call("GET", "Bearer nope");
		expect(res.statusCode).toBe(401);
		expect(purge).not.toHaveBeenCalled();
	});

	it("est fermée si CRON_SECRET n'est pas configuré", async () => {
		delete process.env.CRON_SECRET;
		const res = await call("GET", "Bearer ");
		expect(res.statusCode).toBe(401);
		expect(purge).not.toHaveBeenCalled();
	});

	it("refuse les méthodes autres que GET / POST", async () => {
		const res = await call("DELETE", "Bearer s3cret");
		expect(res.statusCode).toBe(405);
	});

	it("lance la purge avec le bon secret et renvoie le bilan", async () => {
		const res = await call("GET", "Bearer s3cret");
		expect(res.statusCode).toBe(200);
		expect(res.body).toEqual({ purged: 2, failed: 0 });
		expect(purge).toHaveBeenCalledOnce();
	});

	it("renvoie 500 si la purge plante", async () => {
		purge.mockRejectedValueOnce(new Error("boom"));
		vi.spyOn(console, "error").mockImplementation(() => {});
		const res = await call("GET", "Bearer s3cret");
		expect(res.statusCode).toBe(500);
	});
});
