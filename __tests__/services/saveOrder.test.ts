import { describe, expect, it } from "vitest";
import { Level } from "../../generated/prisma/client";
import { cvSaveService } from "../../src/services/cv/cvSaveService";
import { profileSaveService } from "../../src/services/profile/profileSaveService";
import type { CvSaveInput } from "../../src/services/schemas/cvSave.schema";
import type { ProfileSaveInput } from "../../src/services/schemas/profileSave.schema";
import { createTestTemplate } from "../utils/create-test-template";
import { createTestUser } from "../utils/create-test-user";

type Item = { id?: string; clientKey: string; order: number; content: Record<string, unknown> };
/** Ligne relue en base : l'id et le numéro suffisent. */
type Row = { id: string; order: number } & Record<string, { id: string; order: number }[]>;

const item = (key: string, order: number, content: Record<string, unknown>): Item => ({
	clientKey: key,
	order,
	content: { settings: {}, ...content },
});

const dates = { start: new Date(2020, 0, 1), end: new Date(2021, 0, 1) };
const names = ["A", "B", "C"];
const missions = () => names.map((n, i) => item(n, i + 1, { content: `Mission ${n}` }));
const catalog = (n: string) =>
	names.map((x, i) => item(x, i + 1, { name: `ordre-${n}-${x}`, level: Level.Expert }));

/** Section → [contenu d'un élément, liste imbriquée dans la saisie, la même une fois relue]. */
const SECTIONS = {
	experience: [(n: string) => ({ title: n, company: n, ...dates }), "missions"],
	project: [(n: string) => ({ title: n, ...dates }), "missions"],
	volunteering: [(n: string) => ({ title: n, organisation: n, ...dates }), "missions"],
	formation: [(n: string) => ({ title: n, organismeFormation: n, ...dates })],
	education: [(n: string) => ({ title: n, school: n, degree: n, ...dates })],
	publication: [(n: string) => ({ title: n, ...dates })],
	certification: [(n: string) => ({ title: n, organismeCertification: n })],
	prize: [(n: string) => ({ title: n, icon: "i", domaine: n })],
	expertise: [(n: string) => ({ title: n, level: Level.Expert })],
	socialMedia: [(n: string) => ({ socialNetwork: n, username: n, icon: "i" })],
	passion: [(n: string) => ({ title: n, icon: "i" })],
	language: [(n: string) => ({ name: n, level: Level.Expert })],
	strength: [(n: string) => ({ title: n, icon: "i" })],
	stat: [(n: string) => ({ label: n, value: n })],
	achievement: [(n: string) => ({ title: n })],
	skillGroup: [(n: string) => ({ title: n }), "skills"],
	competenceGroup: [(n: string) => ({ title: n }), "competences"],
	tagGroup: [(n: string) => ({ title: n }), "tags"],
} as const satisfies Record<string, readonly [(n: string) => object, string?]>;
type Section = keyof typeof SECTIONS;
const sections = Object.keys(SECTIONS) as Section[];

function buildItems(section: Section): Item[] {
	const [content, nested] = SECTIONS[section] as readonly [(n: string) => object, string?];
	return names.map((n, i) =>
		item(n, i + 1, {
			...content(n),
			...(nested ? { [nested]: nested === "missions" ? missions() : catalog(n) } : {}),
		}),
	);
}

/** Reprend les ids enregistrés, comme l'écran après une sauvegarde. */
function withIds(
	items: Item[],
	rows: Row[],
	nested: string | undefined,
	savedNested: string,
): Item[] {
	return items.map((it) => {
		const row = rows.find((r) => r.order === it.order);
		if (!row) throw new Error("ligne absente");
		const children = nested ? (it.content[nested] as Item[]) : [];
		return {
			...it,
			id: row.id,
			content: {
				...it.content,
				...(nested
					? { [nested]: withIds(children, row[savedNested] as Row[], undefined, "") }
					: {}),
			},
		};
	});
}

const reversed = (items: Item[]) => [...items].reverse().map((it, i) => ({ ...it, order: i + 1 }));
const ids = (rows: { id: string; order: number }[]) =>
	[...rows].sort((a, b) => a.order - b.order).map((r) => r.id);

/** Enregistre, inverse les éléments et leurs sous-éléments, puis compare l'ordre relu. */
async function checkReorder(
	section: Section,
	savedNested: string,
	save: (items: Item[]) => Promise<Row[]>,
) {
	const nested = (SECTIONS[section] as readonly [unknown, string?])[1];
	const first = await save(buildItems(section));
	const items = withIds(buildItems(section), first, nested, savedNested);
	const next = reversed(items).map((it) => ({
		...it,
		content: {
			...it.content,
			...(nested ? { [nested]: reversed(it.content[nested] as Item[]) } : {}),
		},
	}));

	const rows = await save(next);

	expect(ids(rows)).toEqual(ids(first).reverse());
	if (nested) {
		for (const row of first) {
			const after = rows.find((r) => r.id === row.id);
			expect(ids(after?.[savedNested] ?? [])).toEqual(ids(row[savedNested] ?? []).reverse());
		}
	}
	return rows;
}

describe("CV enregistré : ordre modifié", () => {
	const CV_ROWS: Partial<Record<Section, [string, string]>> = {
		experience: ["experiences", "cvMissions"],
		project: ["projects", "cvMissions"],
		volunteering: ["volunteerings", "cvMissions"],
		socialMedia: ["socialMedias", ""],
		skillGroup: ["skillGroups", "skills"],
		competenceGroup: ["competences", "cvCompetences"],
		tagGroup: ["tagGroups", "tags"],
	};

	async function cvSaver(section: Section) {
		const user = await createTestUser();
		const template = await createTestTemplate();
		let cvId: string | undefined;
		return async (content: Item[]) => {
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
		};
	}

	it.each(sections)("%s : éléments et sous-éléments inversés", async (section) => {
		await checkReorder(section, CV_ROWS[section]?.[1] ?? "", await cvSaver(section));
	});

	it("nouvelle expérience ajoutée en tête", async () => {
		const save = await cvSaver("experience");
		const first = await save(buildItems("experience"));
		const kept = withIds(buildItems("experience"), first, "missions", "cvMissions");
		const added = item("Z", 1, { title: "Z", company: "Z", ...dates, missions: [] });

		const rows = await save([added, ...kept.map((it) => ({ ...it, order: it.order + 1 }))]);

		expect(ids(rows).slice(1)).toEqual(ids(first));
	});
});

describe("Profil enregistré : ordre modifié", () => {
	const PROFILE_ROWS: Partial<Record<Section, [string, string]>> = {
		experience: ["experiences", "missions"],
		project: ["projects", "missions"],
		volunteering: ["volunteerings", "missions"],
		skillGroup: ["skills", "skills"],
		competenceGroup: ["competences", "competences"],
		tagGroup: ["tags", "tags"],
	};

	async function profileSaver(section: Section) {
		const user = await createTestUser();
		return async (content: Item[]) => {
			const saved = await profileSaveService.save(user.id, {
				firstName: "Ada",
				lastName: "Lovelace",
				drivingLicenses: [],
				hasVehicle: false,
				[`${section}s`]: content,
			} as unknown as ProfileSaveInput);
			const key = PROFILE_ROWS[section]?.[0] ?? `${section}s`;
			return (saved as unknown as Record<string, Row[]>)[key] ?? [];
		};
	}

	it.each(sections)("%s : éléments et sous-éléments inversés", async (section) => {
		await checkReorder(section, PROFILE_ROWS[section]?.[1] ?? "", await profileSaver(section));
	});

	it("suppression puis ajout : le numéro en double envoyé par l'écran est accepté", async () => {
		const save = await profileSaver("strength");
		const first = await save(buildItems("strength"));
		const [a, , c] = withIds(buildItems("strength"), first, undefined, "");
		if (!a || !c) throw new Error("éléments absents");

		// A(1), C(3), puis l'ajout numéroté « longueur + 1 » = 3
		const rows = await save([a, c, item("D", 3, { title: "D", icon: "i" })]);

		expect(ids(rows).slice(0, 2)).toEqual([a.id, c.id]);
		expect(rows).toHaveLength(3);
	});
});
