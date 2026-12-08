import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
	buildCatalogBlock,
	CATALOG_BEGIN,
	CATALOG_END,
	type CatalogRow,
	extractCatalogBlock,
	parseNotes,
	replaceCatalogBlock,
	toCatalogRows,
} from "../../prisma/seedDatas/cv-template/catalogDoc";
import {
	PREMIUM_SEED_TEMPLATE_NAMES,
	seedTemplates,
} from "../../prisma/seedDatas/cv-template/index";

const DOC_PATH = path.resolve(__dirname, "../../docs/cv-templates-catalog.md");

function rowsFixture(): CatalogRow[] {
	return [
		{
			name: "Alpha",
			pageLayout: "OneColumnModel",
			sectionHeader: "HeaderOne",
			headerPlacement: "top",
			color: "red-600",
			premium: false,
			notes: "",
		},
		{
			name: "Beta",
			pageLayout: "TwoColumnSideBar",
			sectionHeader: "HeaderSplitOne",
			headerPlacement: "split",
			color: "black",
			premium: true,
			notes: "sidebar sombre",
		},
	];
}

describe("catalogue des templates (docs/cv-templates-catalog.md)", () => {
	it("le bloc généré du document est à jour avec seedTemplates", () => {
		const doc = readFileSync(DOC_PATH, "utf8");
		const rows = toCatalogRows(seedTemplates, PREMIUM_SEED_TEMPLATE_NAMES, parseNotes(doc));
		const attendu = buildCatalogBlock(rows);
		// Message explicite : la correction est toujours la même commande.
		expect(extractCatalogBlock(doc), "Inventaire périmé : lancer `npm run catalog:templates`").toBe(
			attendu,
		);
	});

	it("chaque template premium du seed a une note rédigée", () => {
		const doc = readFileSync(DOC_PATH, "utf8");
		const notes = parseNotes(doc);
		const sansNote = [...PREMIUM_SEED_TEMPLATE_NAMES].filter((nom) => !notes.get(nom));
		expect(sansNote).toEqual([]);
	});
});

describe("catalogDoc", () => {
	it("compte et répartit les templates", () => {
		const bloc = buildCatalogBlock(rowsFixture());
		expect(bloc).toContain("| Templates dans `seedTemplates` | **2** |");
		expect(bloc).toContain("| `OneColumnModel` | 1 | Alpha |");
		expect(bloc).toContain("| `TwoColumnSideBar` | 1 | Beta (premium) |");
		expect(bloc).toContain("| `OneColumnWithLeftBar` | 0 | — |");
		expect(bloc).toContain(
			"| 2 | Beta | TwoColumnSideBar | HeaderSplitOne | split | black | **oui** | sidebar sombre |",
		);
	});

	it("neutralise la barre verticale dans les notes", () => {
		const rows = rowsFixture();
		rows[0] = { ...rows[0]!, notes: "a | b" };
		expect(buildCatalogBlock(rows)).toContain("| a / b |");
	});

	it("relit les notes d'un tableau généré (aller-retour)", () => {
		const notes = parseNotes(buildCatalogBlock(rowsFixture()));
		expect([...notes.entries()]).toEqual([["Beta", "sidebar sombre"]]);
	});

	it("relit les notes de l'ancien format (colonne Premium)", () => {
		const ancien = [
			"| 31  | Madrid     | TwoColumnCenter  | HeaderFour       | top             | green-600   | non (bandeau gris)           |",
			"| 51  | Valencia   | TwoColumnSideBar | HeaderSplitThree   | split           | green-600   | **oui** (photo + contacts)  |",
			"| 1   | Stockholm  | OneColumnModel   | HeaderOne        | top             | yellow-600  | non                          |",
		].join("\n");
		expect([...parseNotes(ancien).entries()]).toEqual([
			["Madrid", "bandeau gris"],
			["Valencia", "photo + contacts"],
		]);
	});

	it("lève une erreur claire si un champ manque dans un seed", () => {
		expect(() => toCatalogRows([{ name: "Zed" }], new Set(), new Map())).toThrow(
			"Template « Zed » : pageLayout manquant dans le seed",
		);
	});

	it("remplace le bloc en conservant le reste et les fins de ligne", () => {
		const doc = `avant\r\n${CATALOG_BEGIN}\r\nancien\r\n${CATALOG_END}\r\naprès\r\n`;
		const next = replaceCatalogBlock(doc, `${CATALOG_BEGIN}\nnouveau\n${CATALOG_END}`);
		expect(next).toBe(`avant\r\n${CATALOG_BEGIN}\r\nnouveau\r\n${CATALOG_END}\r\naprès\r\n`);
	});

	it("refuse un document sans marqueurs", () => {
		expect(() => replaceCatalogBlock("rien", "x")).toThrow("Marqueurs");
	});
});
