/**
 * Régénère le bloc « inventaire » de docs/cv-templates-catalog.md depuis `seedTemplates`.
 * Usage : npm run catalog:templates
 * La colonne « Notes » du tableau détaillé est relue dans le document et conservée.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
	buildCatalogBlock,
	parseNotes,
	replaceCatalogBlock,
	toCatalogRows,
} from "../prisma/seedDatas/cv-template/catalogDoc";
import { PREMIUM_SEED_TEMPLATE_NAMES, seedTemplates } from "../prisma/seedDatas/cv-template/index";

const DOC = path.resolve(process.cwd(), "docs/cv-templates-catalog.md");

const current = readFileSync(DOC, "utf8");
const rows = toCatalogRows(seedTemplates, PREMIUM_SEED_TEMPLATE_NAMES, parseNotes(current));
writeFileSync(DOC, replaceCatalogBlock(current, buildCatalogBlock(rows)));
console.log(`docs/cv-templates-catalog.md régénéré (${rows.length} templates).`);
