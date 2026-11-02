import { describe, expect, it } from "vitest";
import {
	PROFILE_INFORMATIONS_PATH,
	parseRecoverCvId,
	recoverCvHref,
} from "../../../src/features/profile/profileRoutes";

describe("recoverCvHref", () => {
	it("pointe vers la page informations avec l'id du CV", () => {
		expect(recoverCvHref("cv_123")).toBe(`${PROFILE_INFORMATIONS_PATH}?recoverCv=cv_123`);
	});

	it("encode les caractères spéciaux de l'id", () => {
		expect(recoverCvHref("a&b=c")).toBe(`${PROFILE_INFORMATIONS_PATH}?recoverCv=a%26b%3Dc`);
	});

	it("round-trip avec parseRecoverCvId", () => {
		const id = "a&b=c";
		const query = new URL(recoverCvHref(id), "http://x").searchParams.get("recoverCv");

		expect(parseRecoverCvId(query ?? undefined)).toBe(id);
	});
});

describe("parseRecoverCvId", () => {
	it("renvoie l'id quand c'est une chaîne non vide", () => {
		expect(parseRecoverCvId("cv_1")).toBe("cv_1");
	});

	it.each([undefined, "", "   ", ["a", "b"]])("ignore %j", (value) => {
		expect(parseRecoverCvId(value)).toBeNull();
	});
});
