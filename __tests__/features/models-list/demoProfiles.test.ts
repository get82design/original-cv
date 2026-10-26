import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { basicIconsRegister } from "@/features/cv-editor/component/template/register/IconBasicRegister";
import { socialIconsRegister } from "@/features/cv-editor/component/template/register/IconSocialMediaRegister";
import {
	buildDemoDatas,
	buildDemoFormValues,
	DEFAULT_DEMO_PROFILE_ID,
	DEMO_PROFILES,
	demoMonthToDate,
	getDemoProfile,
} from "@/features/models-list/demoProfiles";
import { cvSaveSchema } from "@/services/schemas/cvSave.schema";

/** Collecte tous les `clientKey` d’un arbre de données. */
function collectClientKeys(node: unknown, out: string[] = []): string[] {
	if (Array.isArray(node)) {
		for (const child of node) collectClientKeys(child, out);
	} else if (node && typeof node === "object" && !(node instanceof Date)) {
		for (const [k, v] of Object.entries(node)) {
			if (k === "clientKey" && typeof v === "string") out.push(v);
			else collectClientKeys(v, out);
		}
	}
	return out;
}

describe("demoMonthToDate", () => {
	it("convertit AAAA-MM en 1er du mois (UTC)", () => {
		expect(demoMonthToDate("2024-03").toISOString()).toBe("2024-03-01T00:00:00.000Z");
	});

	it.each(["2024", "2024-13", "2024-00", "03-2024", "2024-3", ""])("refuse « %s »", (value) => {
		expect(() => demoMonthToDate(value)).toThrow(/Mois invalide/);
	});
});

describe("registre des profils exemples", () => {
	it("a des ids uniques et le profil par défaut existe", () => {
		const ids = DEMO_PROFILES.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(ids).toContain(DEFAULT_DEMO_PROFILE_ID);
	});

	it("couvre 5 profils distincts (employeurs et noms jamais partagés)", () => {
		expect(DEMO_PROFILES).toHaveLength(5);
		const names = DEMO_PROFILES.map((p) => `${p.header.prenom} ${p.header.nom}`);
		expect(new Set(names).size).toBe(5);
		const companies = DEMO_PROFILES.flatMap((p) => p.experience.map((e) => e.company));
		expect(new Set(companies).size).toBe(companies.length);
	});

	it("lève une erreur pour un id inconnu", () => {
		expect(() => getDemoProfile("inconnu")).toThrow(/inconnu/);
	});
});

describe.each(DEMO_PROFILES.map((p) => [p.id, p] as const))("profil %s", (_id, profile) => {
	const form = buildDemoFormValues(profile);

	it("respecte le schéma de sauvegarde CV", () => {
		const parsed = cvSaveSchema.safeParse({ ...form, templateId: "tpl-test" });
		expect(parsed.success, parsed.success ? "" : JSON.stringify(parsed.error.issues)).toBe(true);
	});

	it("génère des clientKey tous uniques", () => {
		const keys = collectClientKeys(buildDemoDatas(profile));
		expect(keys.length).toBeGreaterThan(0);
		expect(new Set(keys).size).toBe(keys.length);
	});

	it("remplit toutes les sections (le template choisit ce qu’il active)", () => {
		const lists = [
			profile.experience,
			profile.education,
			profile.formation,
			profile.certification,
			profile.prize,
			profile.expertise,
			profile.language,
			profile.passion,
			profile.strength,
			profile.stat,
			profile.achievement,
			profile.publication,
			profile.volunteering,
			profile.project,
			profile.socialMedia,
			profile.competenceGroups,
			profile.skillGroups,
			profile.tagGroups,
		];
		for (const list of lists) expect(list.length).toBeGreaterThan(0);
		expect(profile.description.length).toBeGreaterThan(0);
		expect(profile.philosophy.citation.length).toBeGreaterThan(0);
	});

	it("n’utilise que des icônes présentes dans les registres", () => {
		for (const x of [...profile.passion, ...profile.strength]) {
			expect(basicIconsRegister, x.icon).toHaveProperty(x.icon);
		}
		for (const x of profile.socialMedia) {
			expect(socialIconsRegister, x.icon).toHaveProperty(x.icon);
		}
	});

	it("a des dates cohérentes (début ≤ fin)", () => {
		const dated = [
			...profile.experience,
			...profile.education,
			...profile.formation,
			...profile.volunteering,
			...profile.project,
		];
		for (const d of dated) {
			if (d.end) {
				expect(demoMonthToDate(d.start).getTime()).toBeLessThanOrEqual(
					demoMonthToDate(d.end).getTime(),
				);
			}
		}
	});

	it("ne contient ni LaTeX ni coordonnées réelles (domaine et plage de numéros réservés à la fiction)", () => {
		const text = JSON.stringify(profile);
		expect(text).not.toMatch(/\$|\\text|\\,/);
		expect(profile.header.email).toMatch(/@example\.com$/);
		expect(profile.header.phone).toMatch(/^06 39 98 \d{2} \d{2}$/);
	});

	it("garde les trois listes compétences / skills / tags non vides et sans doublon dans un groupe", () => {
		for (const g of profile.competenceGroups) {
			expect(new Set(g.items).size).toBe(g.items.length);
		}
		for (const g of profile.skillGroups) {
			const names = g.items.map((s) => s.name);
			expect(new Set(names).size).toBe(names.length);
		}
		for (const g of profile.tagGroups) {
			expect(new Set(g.items).size).toBe(g.items.length);
		}
	});

	it("utilise une photo existante, carrée, propagée dans le formulaire", async () => {
		expect(profile.photo).toBe(`/assets/demo-profiles/${profile.id}.jpg`);
		expect(form.photo).toBe(profile.photo);
		const file = path.join(process.cwd(), "public", profile.photo);
		expect(existsSync(file)).toBe(true);
		const { width, height } = await sharp(file).metadata();
		expect(width).toBe(height);
	});

	it("laisse les modules vides (remplis par switchTemplate)", () => {
		expect(form.modules).toEqual([]);
		expect(form.templateId).toBe("");
	});
});
