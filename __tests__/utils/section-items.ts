import { Level } from "../../generated/prisma/client";

export type Item = {
	id?: string;
	clientKey: string;
	order: number;
	content: Record<string, unknown>;
};
/** Ligne relue en base : l'id et le numéro suffisent. */
export type Row = { id: string; order: number } & Record<string, { id: string; order: number }[]>;

export const item = (key: string, order: number, content: Record<string, unknown>): Item => ({
	clientKey: key,
	order,
	content: { settings: {}, ...content },
});

export const dates = { start: new Date(2020, 0, 1), end: new Date(2021, 0, 1) };
const names = ["A", "B", "C"];
const missions = () => names.map((n, i) => item(n, i + 1, { content: `Mission ${n}` }));
const catalog = (n: string) =>
	names.map((x, i) => item(x, i + 1, { name: `ordre-${n}-${x}`, level: Level.Expert }));

/** Section → [contenu d'un élément, liste imbriquée dans la saisie, la même une fois relue]. */
export const SECTIONS = {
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
export type Section = keyof typeof SECTIONS;
export const sections = Object.keys(SECTIONS) as Section[];

export function buildItems(section: Section): Item[] {
	const [content, nested] = SECTIONS[section] as readonly [(n: string) => object, string?];
	return names.map((n, i) =>
		item(n, i + 1, {
			...content(n),
			...(nested ? { [nested]: nested === "missions" ? missions() : catalog(n) } : {}),
		}),
	);
}

/** Reprend les ids enregistrés, comme l'écran après une sauvegarde. */
export function withIds(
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

/** Section → [liste relue sur le CV, sous-liste relue]. */
export const CV_ROWS: Partial<Record<Section, [string, string]>> = {
	experience: ["experiences", "cvMissions"],
	project: ["projects", "cvMissions"],
	volunteering: ["volunteerings", "cvMissions"],
	socialMedia: ["socialMedias", ""],
	skillGroup: ["skillGroups", "skills"],
	competenceGroup: ["competences", "cvCompetences"],
	tagGroup: ["tagGroups", "tags"],
};

/** Section → [liste relue sur le profil, sous-liste relue]. */
export const PROFILE_ROWS: Partial<Record<Section, [string, string]>> = {
	experience: ["experiences", "missions"],
	project: ["projects", "missions"],
	volunteering: ["volunteerings", "missions"],
	skillGroup: ["skills", "skills"],
	competenceGroup: ["competences", "competences"],
	tagGroup: ["tags", "tags"],
};
