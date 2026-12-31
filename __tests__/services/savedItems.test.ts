import { describe, expect, it } from "vitest";
import { Level } from "../../generated/prisma/client";
import { prismaTest } from "../../lib/prismaTest";
import { planCatalogLinks } from "../../src/services/commons/savedItems";
import { cvSaveService } from "../../src/services/cv/cvSaveService";
import { cvService } from "../../src/services/cv/cvService";
import { profileSaveService } from "../../src/services/profile/profileSaveService";
import { profileService } from "../../src/services/profile/profileService";
import type { CvSaveInput } from "../../src/services/schemas/cvSave.schema";
import type { ProfileSaveInput } from "../../src/services/schemas/profileSave.schema";
import { createTestTemplate } from "../utils/create-test-template";
import { createTestUser } from "../utils/create-test-user";
import {
	buildItems,
	CV_ROWS,
	type Item,
	item,
	PROFILE_ROWS,
	type Row,
	SECTIONS,
	type Section,
	sections,
	withIds,
} from "../utils/section-items";

type Account = {
	save: (section: Section, content: Item[]) => Promise<Row[]>;
	/** Contenu relu en base, pour vérifier que rien n'a bougé. */
	read: () => Promise<string>;
};

async function cvAccount(): Promise<Account> {
	const user = await createTestUser();
	const template = await createTestTemplate();
	let cvId = "";
	return {
		save: async (section, content) => {
			const saved = await cvSaveService.save(user.id, {
				...(cvId ? { cvId } : {}),
				templateId: template.id,
				title: "CV",
				modules: [],
				datas: { [section]: { title: section, content } },
			} as unknown as CvSaveInput);
			cvId = saved.id;
			const key = CV_ROWS[section]?.[0] ?? `${section}s`;
			return (saved as unknown as Record<string, Row[]>)[key] ?? [];
		},
		read: async () => JSON.stringify(await cvService.findById(cvId)),
	};
}

async function profileAccount(): Promise<Account> {
	const user = await createTestUser();
	return {
		save: async (section, content) => {
			const saved = await profileSaveService.save(user.id, {
				firstName: "Ada",
				lastName: "Lovelace",
				drivingLicenses: [],
				hasVehicle: false,
				[`${section}s`]: content,
			} as unknown as ProfileSaveInput);
			const key = PROFILE_ROWS[section]?.[0] ?? `${section}s`;
			return (saved as unknown as Record<string, Row[]>)[key] ?? [];
		},
		read: async () => JSON.stringify(await profileService.findCompleteByUserId(user.id)),
	};
}

const SIDES = [
	["CV", cvAccount, CV_ROWS],
	["Profil", profileAccount, PROFILE_ROWS],
] as const;

describe.each(SIDES)("%s : éléments d'un autre compte", (_side, account, rowsOf) => {
	it.each(sections)("%s : jamais modifiés", async (section) => {
		const [victim, attacker] = [await account(), await account()];
		const nested = (SECTIONS[section] as readonly [unknown, string?])[1];
		const rows = await victim.save(section, buildItems(section));
		const before = await victim.read();
		const stolen = withIds(buildItems(section), rows, nested, rowsOf[section]?.[1] ?? "");

		await expect(attacker.save(section, stolen)).rejects.toMatchObject({ code: "FORBIDDEN" });
		expect(await victim.read()).toBe(before);

		if (!nested) return;
		// Élément à soi, sous-éléments volés : missions refusées, compétences et tags recréés chez soi.
		const own = stolen.map(({ id: _id, ...rest }) => rest);
		const attempt = attacker.save(section, own);
		if (nested === "missions") {
			await expect(attempt).rejects.toMatchObject({ code: "FORBIDDEN" });
		} else {
			await attempt;
		}
		expect(await victim.read()).toBe(before);
	});
});

/** [section, sous-liste saisie, champ d'id du catalogue, table du catalogue] */
const CATALOGS = [
	["skillGroup", "skills", "skillId", "skill"],
	["competenceGroup", "competences", "competenceId", "competence"],
	["tagGroup", "tags", "tagId", "tag"],
] as const;

describe.each(SIDES)("%s : catalogue commun", (_side, account, rowsOf) => {
	describe.each(CATALOGS)("%s", (section, nested, idField, table) => {
		type Link = { id: string; order: number } & Record<string, unknown>;
		const link = (name: string, order: number, from?: Link): Item => ({
			...item(name, order, {
				name,
				level: Level.Expert,
				...(from ? { [idField]: from[idField] } : {}),
			}),
			...(from ? { id: from.id } : {}),
		});
		const group = (links: Item[], order = 1, id?: string): Item => ({
			...item(`g${order}`, order, { title: `G${order}`, [nested]: links }),
			...(id ? { id } : {}),
		});
		const linksOf = (row: Row | undefined) =>
			[...((row?.[rowsOf[section]?.[1] ?? ""] ?? []) as unknown as Link[])].sort(
				(a, b) => a.order - b.order,
			);
		const namesOf = (row: Row | undefined) =>
			linksOf(row).map((l) => (l[table] as { name: string }).name);
		const count = (name: string) =>
			(prismaTest[table] as typeof prismaTest.skill).count({ where: { name } });

		it("nom modifié : nouvelle entrée, celle des autres comptes garde son nom", async () => {
			const [me, other] = [await account(), await account()];
			await other.save(section, [group([link("Excel", 1)])]);
			const [first] = await me.save(section, [group([link("Excel", 1)])]);
			const before = await other.read();

			const [renamed] = await me.save(section, [
				group([link("Excel avancé", 1, linksOf(first)[0])], 1, first?.id),
			]);

			expect(namesOf(renamed)).toEqual(["Excel avancé"]);
			expect(await other.read()).toBe(before);
			expect([await count("Excel"), await count("Excel avancé")]).toEqual([1, 1]);
		});

		it("même nom depuis plusieurs comptes en même temps : une seule entrée", async () => {
			const accounts = [await account(), await account(), await account()];
			const spellings = [" Figma ", "FIGMA", "figma"];
			await Promise.all(
				accounts.map((a, i) => a.save(section, [group([link(spellings[i] ?? "", 1)])])),
			);
			const entries = await (prismaTest[table] as typeof prismaTest.skill).findMany();
			expect(entries.map((e) => e.name.toLowerCase())).toEqual(["figma"]);
		});

		it("majuscules et espaces ignorés : première écriture gardée", async () => {
			const [first, me] = [await account(), await account()];
			await first.save(section, [group([link("Écoute  active", 1)])]);

			const [saved] = await me.save(section, [
				group([link(" ÉCOUTE ACTIVE ", 1), link("écoute   active", 2)]),
			]);

			expect(namesOf(saved)).toEqual(["Écoute active"]);
		});

		it.each([
			["Résumé", "Resume"],
			["Node.js", "Nodejs"],
			["C_", "C#"],
			["100%", "1000"],
		])("%s et %s restent deux entrées", async (a, b) => {
			const me = await account();
			await me.save(section, [group([link(b, 1)])]);
			const [saved] = await me.save(section, [group([link(a, 1), link(b, 2)])]);
			expect(namesOf(saved)).toEqual([a, b]);
		});

		it("noms échangés ou en double dans un groupe : enregistré sans erreur", async () => {
			const me = await account();
			const [first] = await me.save(section, [group([link("A", 1), link("B", 2)])]);
			const [a, b] = linksOf(first);

			const [swapped] = await me.save(section, [
				group([link("B", 1, a), link("A", 2, b)], 1, first?.id),
			]);
			expect(namesOf(swapped)).toEqual(["B", "A"]);

			const [single] = await me.save(section, [group([link("A", 1), link("A", 2)], 1, first?.id)]);
			expect(namesOf(single)).toEqual(["A"]);
		});

		it.each([
			["premier vers second", 0],
			["second vers premier", 1],
		])("glissé d'un groupe à l'autre (%s)", async (_label, source) => {
			const me = await account();
			const rows = await me.save(section, [group([link("A", 1)], 1), group([link("B", 1)], 2)]);
			const byOrder = [...rows].sort((x, y) => x.order - y.order);
			const links = byOrder.map((r) => linksOf(r)[0]);
			const both = [link("A", 1, links[0]), link("B", 2, links[1])];

			const saved = await me.save(section, [
				group(source === 0 ? [] : both, 1, byOrder[0]?.id),
				group(source === 0 ? both : [], 2, byOrder[1]?.id),
			]);

			const names = [...saved].sort((x, y) => x.order - y.order).map(namesOf);
			expect(names).toEqual(source === 0 ? [[], ["A", "B"]] : [["A", "B"], []]);
		});
	});
});

describe("planCatalogLinks", () => {
	it("ne garde l'id que d'une ligne du groupe reliée à la même entrée", () => {
		const rows = [
			{ id: "r1", catalogId: "excel" },
			{ id: "r2", catalogId: "word" },
		];
		const plan = planCatalogLinks(
			[
				{ id: "r1", catalogId: "excel" },
				{ id: "r2", catalogId: "figma" },
				{ id: "ailleurs", catalogId: "word" },
				{ catalogId: "excel" },
			],
			rows,
		);
		expect(plan).toEqual([
			{ id: "r1", catalogId: "excel" },
			{ id: undefined, catalogId: "figma" },
			{ id: undefined, catalogId: "word" },
		]);
	});
});

/** Sections dont deux éléments peuvent porter le même titre, nom ou libellé. */
const TITLED = sections.filter((s) => !CATALOGS.some(([group]) => group === s));

describe.each(SIDES)("%s : même titre dans une section", (_side, account) => {
	it.each(TITLED)("%s : enregistré, puis renommé sans refus", async (section) => {
		const me = await account();
		const [first, second] = buildItems(section);
		if (!first || !second) throw new Error(section);
		const twice = [first, { ...second, content: first.content }];

		const rows = await me.save(section, twice);
		expect(rows).toHaveLength(2);

		// Deux éléments distincts prennent ensuite le même titre, puis échangent leurs contenus.
		const other = await account();
		const saved = await other.save(section, [first, second]);
		const ids = [...saved].sort((a, b) => a.order - b.order).map((r) => r.id);
		const same = twice.map((it, i) => ({ ...it, id: ids[i] }));
		expect(await other.save(section, same as Item[])).toHaveLength(2);
		const swapped = [
			{ ...first, id: ids[0], content: second.content },
			{ ...second, id: ids[1], content: first.content },
		];
		expect(await other.save(section, swapped as Item[])).toHaveLength(2);
	});
});
