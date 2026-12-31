import { readFileSync } from "node:fs";
import { prismaTest } from "../../lib/prismaTest";

/** Liste des tables publiques (hors migrations), mise en cache : le schéma ne change pas pendant un run. */
let cachedTables: string[] | null = null;

async function getTables(): Promise<string[]> {
	if (cachedTables) {
		return cachedTables;
	}
	const rows = await prismaTest.$queryRaw<Array<{ tablename: string }>>`
SELECT tablename
FROM pg_tables
WHERE schemaname = 'public'
AND tablename NOT LIKE 'pg_%'
AND tablename <> '_prisma_migrations';
`;
	cachedTables = rows.map((t) => t.tablename);
	return cachedTables;
}

/**
 * Vide uniquement les tables qui contiennent des lignes :
 * un SELECT d’existence est bien moins coûteux qu’un TRUNCATE sur toutes les tables.
 */
export async function resetTestDB() {
	const tables = await getTables();
	if (tables.length === 0) {
		return;
	}

	const probe = tables
		.map((t) => `SELECT '${t}' AS tablename WHERE EXISTS (SELECT 1 FROM "public"."${t}")`)
		.join(" UNION ALL ");
	const dirty = await prismaTest.$queryRawUnsafe<Array<{ tablename: string }>>(probe);

	if (dirty.length === 0) {
		return;
	}

	const tableNames = dirty.map((t) => `"${t.tablename}"`).join(", ");
	await prismaTest.$executeRawUnsafe(`TRUNCATE TABLE ${tableNames} RESTART IDENTITY CASCADE;`);
}

export async function disconnectTestDB() {
	await prismaTest.$disconnect();
}

const CATALOG_INDEXES =
	"prisma/migrations/20261231100000_catalog_names_case_insensitive/migration.sql";

/**
 * Index uniques du catalogue sur lower(name), lus dans leur migration : absents de schema.prisma,
 * ils ne sont pas créés par `db push`.
 */
export async function ensureCatalogIndexes() {
	const statements =
		readFileSync(CATALOG_INDEXES, "utf8").match(/^CREATE UNIQUE INDEX .*;/gm) ?? [];
	for (const sql of statements) {
		await prismaTest.$executeRawUnsafe(sql.replace("INDEX", "INDEX IF NOT EXISTS"));
	}
}
