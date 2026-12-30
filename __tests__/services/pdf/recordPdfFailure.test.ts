import { afterEach, describe, expect, it, vi } from "vitest";
import { adminApiErrorService } from "@/services/admin/adminApiErrorService";
import { recordPdfFailure, redactTokens } from "@/services/pdf/recordPdfFailure";
import { prismaTest } from "../../../lib/prismaTest";

afterEach(() => {
	vi.restoreAllMocks();
});

describe("recordPdfFailure", () => {
	it("enregistre le détail technique sans les jetons d'adresse", async () => {
		await recordPdfFailure({
			path: "guest.generate",
			context: "Achat invité a1",
			error: new Error("échec sur https://bl.example/pdf?token=SECRET&x=1"),
		});
		const row = await prismaTest.apiErrorEvent.findFirstOrThrow();
		expect(row).toMatchObject({
			path: "guest.generate",
			code: "INTERNAL_SERVER_ERROR",
			message: "Achat invité a1 : échec sur https://bl.example/pdf?token=***&x=1",
			userId: null,
		});
	});

	it("masque un jeton placé entre guillemets ou en fin de texte", () => {
		expect(redactTokens('goto "http://s/render/cv/1?token=a.b-c" KO, TOKEN=xyz')).toBe(
			'goto "http://s/render/cv/1?token=***" KO, TOKEN=***',
		);
	});

	it("un journal indisponible ne fait pas échouer l'appelant", async () => {
		vi.spyOn(adminApiErrorService, "create").mockRejectedValue(new Error("base KO"));
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		await expect(
			recordPdfFailure({ path: "pdf.generate", context: "Job j1", error: "boom" }),
		).resolves.toBeUndefined();
		expect(log).toHaveBeenCalled();
	});
});
