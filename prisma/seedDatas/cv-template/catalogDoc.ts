/**
 * Génération de la partie « inventaire » de `docs/cv-templates-catalog.md`.
 * Pure : aucune IO, aucune base. Utilisée par `scripts/generate-template-catalog.ts`
 * et par le test de synchronisation `__tests__/seedDatas/templateCatalogDoc.test.ts`.
 */

export const CATALOG_BEGIN = "<!-- BEGIN GENERATED: template-catalog -->";
export const CATALOG_END = "<!-- END GENERATED: template-catalog -->";

export interface CatalogRow {
	name: string;
	pageLayout: string;
	sectionHeader: string;
	headerPlacement: string;
	color: string;
	premium: boolean;
	notes: string;
}

const PAGE_LAYOUTS = [
	"OneColumnModel",
	"TwoColumnSideBar",
	"TwoColumnCenter",
	"OneColumnWithLeftBar",
] as const;

const PLACEMENTS = ["top", "sidebar", "split"] as const;

function str(value: unknown, label: string, name: string): string {
	if (typeof value !== "string" || value === "") {
		throw new Error(`Template « ${name} » : ${label} manquant dans le seed`);
	}
	return value;
}

/** Extrait les champs d'inventaire d'un seed `defineTemplate` (lève si un champ manque). */
export function toCatalogRows(
	templates: readonly unknown[],
	premiumNames: ReadonlySet<string>,
	notesByName: ReadonlyMap<string, string>,
): CatalogRow[] {
	return templates.map((raw) => {
		const t = raw as {
			name?: unknown;
			structure?: { layout?: { headerPlacement?: unknown } };
			defaultStyles?: {
				primaryColor?: { name?: unknown; primary?: unknown };
				components?: { pageLayout?: unknown; sectionHeader?: unknown };
			};
		};
		const name = str(t.name, "nom", "?");
		const color = t.defaultStyles?.primaryColor;
		return {
			name,
			pageLayout: str(t.defaultStyles?.components?.pageLayout, "pageLayout", name),
			sectionHeader: str(t.defaultStyles?.components?.sectionHeader, "sectionHeader", name),
			headerPlacement: str(t.structure?.layout?.headerPlacement, "headerPlacement", name),
			color: `${str(color?.name, "couleur", name)}${typeof color?.primary === "string" ? color.primary : ""}`,
			premium: premiumNames.has(name),
			notes: notesByName.get(name) ?? "",
		};
	});
}

/**
 * Relit la colonne « Notes » d'un catalogue existant (clé : nom du template).
 * Accepte aussi l'ancien format (colonne « Premium » : `non (note)` / `**oui** (note)`).
 */
export function parseNotes(markdown: string): Map<string, string> {
	const notes = new Map<string, string>();
	for (const line of markdown.split(/\r?\n/)) {
		if (!/^\|\s*\d+\s*\|/.test(line)) continue;
		const cells = line.split("|").map((c) => c.trim());
		// cells[0] et le dernier sont vides (bords du tableau)
		const name = cells[2];
		const last = cells[cells.length - 2];
		if (!name || last === undefined) continue;
		const legacy = last.match(/^(?:non|\*\*oui\*\*)\s*(?:\((.*)\))?$/s);
		const note = legacy ? (legacy[1] ?? "") : last;
		if (note) notes.set(name, note);
	}
	return notes;
}

function names(rows: readonly CatalogRow[]): string {
	return [...rows]
		.sort((a, b) => a.name.localeCompare(b.name))
		.map((r) => (r.premium ? `${r.name} (premium)` : r.name))
		.join(", ");
}

function groupTable(
	title: string,
	rows: readonly CatalogRow[],
	key: (r: CatalogRow) => string,
	order: readonly string[],
): string[] {
	const groups = new Map<string, CatalogRow[]>();
	for (const value of order) groups.set(value, []);
	for (const row of rows) {
		const value = key(row);
		groups.set(value, [...(groups.get(value) ?? []), row]);
	}
	const lines = [`| ${title} | Nb | Templates |`, "| --- | --- | --- |"];
	for (const [value, group] of groups) {
		lines.push(`| \`${value}\` | ${group.length} | ${group.length ? names(group) : "—"} |`);
	}
	return lines;
}

function escapeCell(text: string): string {
	// Une barre verticale casserait la colonne du tableau markdown.
	return text.replace(/\|/g, "/");
}

/** Bloc généré, marqueurs inclus. */
export function buildCatalogBlock(rows: readonly CatalogRow[]): string {
	const premium = rows.filter((r) => r.premium);
	const headersInOrder = [...new Set(rows.map((r) => r.sectionHeader))];
	const out: string[] = [
		CATALOG_BEGIN,
		"",
		"> Bloc généré par `npm run catalog:templates` à partir de `seedTemplates` : ne pas le modifier à la main. Seule la colonne **Notes** du tableau détaillé est conservée d'une génération à l'autre. Un test (`templateCatalogDoc.test.ts`) échoue si ce bloc n'est pas à jour.",
		"",
		"## Synthèse",
		"",
		"| Indicateur | Valeur |",
		"| --- | --- |",
		`| Templates dans \`seedTemplates\` | **${rows.length}** |`,
		`| Premium au seed (\`PREMIUM_SEED_TEMPLATE_NAMES\`) | **${premium.length}** : ${premium.map((r) => r.name).join(", ")} |`,
		"",
		"Le seed ne pose ni prix ni `stripePriceId` : à saisir en admin pour qu'un premium soit vendable.",
		"",
		"## Par `pageLayout`",
		"",
		...groupTable("pageLayout", rows, (r) => r.pageLayout, PAGE_LAYOUTS),
		"",
		"## Par `sectionHeader`",
		"",
		...groupTable("sectionHeader", rows, (r) => r.sectionHeader, headersInOrder),
		"",
		"## Par `headerPlacement`",
		"",
		"Valeur par défaut du seed (`sharedLayout`) : `top`. L'effet réel ne concerne que les layouts 2 colonnes (voir [`cv-layout-config.md`](./cv-layout-config.md)).",
		"",
		...groupTable("headerPlacement", rows, (r) => r.headerPlacement, PLACEMENTS),
		"",
		"## Tableau détaillé (ordre `seedTemplates`)",
		"",
		"| # | Nom | pageLayout | sectionHeader | headerPlacement | Couleur | Premium | Notes |",
		"| --- | --- | --- | --- | --- | --- | --- | --- |",
		...rows.map(
			(r, i) =>
				`| ${i + 1} | ${r.name} | ${r.pageLayout} | ${r.sectionHeader} | ${r.headerPlacement} | ${r.color} | ${r.premium ? "**oui**" : "non"} | ${escapeCell(r.notes)} |`,
		),
		"",
		CATALOG_END,
	];
	return out.join("\n");
}

/** Remplace le bloc généré d'un document (les marqueurs doivent exister). */
export function replaceCatalogBlock(markdown: string, block: string): string {
	const crlf = markdown.includes("\r\n");
	const text = markdown.replace(/\r\n/g, "\n");
	const start = text.indexOf(CATALOG_BEGIN);
	const end = text.indexOf(CATALOG_END);
	if (start < 0 || end < start) {
		throw new Error("Marqueurs de bloc généré introuvables dans docs/cv-templates-catalog.md");
	}
	const next = text.slice(0, start) + block + text.slice(end + CATALOG_END.length);
	return crlf ? next.replace(/\n/g, "\r\n") : next;
}

/** Extrait le bloc généré actuel d'un document (marqueurs inclus), fins de ligne normalisées. */
export function extractCatalogBlock(markdown: string): string {
	const text = markdown.replace(/\r\n/g, "\n");
	const start = text.indexOf(CATALOG_BEGIN);
	const end = text.indexOf(CATALOG_END);
	if (start < 0 || end < start) return "";
	return text.slice(start, end + CATALOG_END.length);
}
