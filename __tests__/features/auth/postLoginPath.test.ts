import { describe, expect, it } from "vitest";
import { postLoginPath } from "../../../src/features/auth/postLoginPath";

const ORIGIN = "https://site.test";
const path = (callbackUrl?: string | string[], draft = false) =>
	postLoginPath(callbackUrl, draft, ORIGIN);

describe("postLoginPath", () => {
	it("ouvre la page demandée, même avec un brouillon invité", () => {
		expect(path("/profile/informations?tab=2#bas")).toBe("/profile/informations?tab=2#bas");
		expect(path("https://site.test/cv/abc")).toBe("/cv/abc");
		expect(path(["/profile"], true)).toBe("/profile");
	});

	it("sans page demandée : brouillon invité, sinon accueil", () => {
		expect(path()).toBe("/");
		expect(path(undefined, true)).toBe("/cv/0");
		expect(path("/", true)).toBe("/cv/0");
		expect(path("/login")).toBe("/");
	});

	it.each([
		"https://pirate.test/x",
		"//pirate.test",
		"/\\pirate.test",
		"/.//pirate.test",
		"/\t/pirate.test",
		"javascript:alert(1)",
		"http://",
	])("ignore une adresse externe ou invalide : %s", (value) => {
		expect(path(value)).toBe("/");
	});
});
