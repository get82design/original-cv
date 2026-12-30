import { describe, expect, it } from "vitest";
import { cvSaveService } from "../../src/services/cv/cvSaveService";
import { profileSaveService } from "../../src/services/profile/profileSaveService";
import type { CvSaveInput } from "../../src/services/schemas/cvSave.schema";
import type { ProfileSaveInput } from "../../src/services/schemas/profileSave.schema";
import { createTestTemplate } from "../utils/create-test-template";
import { createTestUser } from "../utils/create-test-user";
import {
	buildItems,
	CV_ROWS,
	dates,
	type Item,
	item,
	PROFILE_ROWS,
	type Row,
	SECTIONS,
	type Section,
	sections,
	withIds,
} from "../utils/section-items";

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
