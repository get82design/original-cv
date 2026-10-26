import { describe, expect, it } from "vitest";
import { DEFAULT_DEMO_PROFILE_ID, DEMO_PROFILES } from "@/features/models-list/demoProfiles";
import {
	DEMO_PROFILE_BY_TEMPLATE,
	demoProfileIdForTemplate,
} from "@/features/models-list/demoProfiles/templateAssociation";
import { TEMPLATE_STYLE_BY_NAME } from "../../../prisma/seedDatas/cv-template/templateStyleCategories";

const profileIds = new Set(DEMO_PROFILES.map((p) => p.id));
const templateNames = Object.keys(TEMPLATE_STYLE_BY_NAME);

describe("association template ↔ profil exemple", () => {
	it("a une entrée explicite pour chaque template seedé, et aucune en trop", () => {
		const expected = templateNames.map((n) => n.toLowerCase()).sort();
		expect(Object.keys(DEMO_PROFILE_BY_TEMPLATE).sort()).toEqual(expected);
	});

	it("n’utilise que des profils existants", () => {
		for (const [name, id] of Object.entries(DEMO_PROFILE_BY_TEMPLATE)) {
			expect(name, "clé en minuscules").toBe(name.toLowerCase());
			expect(profileIds.has(id), `${name} → ${id}`).toBe(true);
		}
	});

	it("est insensible à la casse et aux espaces", () => {
		expect(demoProfileIdForTemplate(" stockholm ")).toBe(demoProfileIdForTemplate("Stockholm"));
		expect(demoProfileIdForTemplate("VALENCIA")).toBe(demoProfileIdForTemplate("Valencia"));
	});

	it("retombe sur le profil par défaut pour un template inconnu", () => {
		expect(demoProfileIdForTemplate("template-cree-en-admin")).toBe(DEFAULT_DEMO_PROFILE_ID);
	});

	it("répartit les profils sur la galerie : chacun sert au moins 5 templates", () => {
		const count = new Map<string, number>();
		for (const name of templateNames) {
			const id = demoProfileIdForTemplate(name);
			count.set(id, (count.get(id) ?? 0) + 1);
		}
		for (const id of profileIds) expect(count.get(id) ?? 0, id).toBeGreaterThanOrEqual(5);
	});
});
