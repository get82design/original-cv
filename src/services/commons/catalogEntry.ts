import { Prisma } from "../../../generated/prisma/client";

/*
 * Compétences et tags : catalogue commun à tous les comptes. « Excel », « excel » et « EXCEL » sont
 * la même entrée, avec l'écriture de la première créée. Accents et ponctuation restent distincts.
 * Garanti en base par un index unique sur lower(name) (migration catalog_names_case_insensitive).
 */
type CatalogTable = "Skill" | "Competence" | "Tag";
type CatalogContent = { name: string; id: string | undefined };

/** Nom tel qu'il est enregistré : sans espaces en trop. */
export function cleanCatalogName(name: string): string {
	return name.trim().replace(/\s+/g, " ");
}

/**
 * Entrée portant ce nom, majuscules et espaces en trop ignorés. SQL direct : le mode `insensitive`
 * de Prisma passe par ILIKE, où « % » et « _ » remplacent n'importe quels caractères.
 */
export async function findCatalogEntry(
	tx: Prisma.TransactionClient,
	table: CatalogTable,
	name: string,
): Promise<{ id: string; name: string } | undefined> {
	const from = Prisma.raw(`"${table}"`);
	const [entry] = await tx.$queryRaw<{ id: string; name: string }[]>`
		SELECT id, name FROM ${from} WHERE lower(name) = lower(${cleanCatalogName(name)})`;
	return entry;
}

/** `insert` ignore les doublons : deux comptes peuvent créer le même nom en même temps. */
async function findOrCreate(
	tx: Prisma.TransactionClient,
	table: CatalogTable,
	name: string,
	insert: () => Promise<unknown>,
): Promise<string> {
	const known = await findCatalogEntry(tx, table, name);
	if (known) return known.id;
	await insert();
	const created = await findCatalogEntry(tx, table, name);
	if (!created) throw new Error(`Entrée de catalogue introuvable après création (${table})`);
	return created.id;
}

/*
 * Le nom saisi décide : entrée existante réutilisée, sinon créée. Une entrée n'est jamais renommée,
 * elle peut servir à d'autres. L'id ne sert que sans nom.
 */
export async function resolveSkillId(
	tx: Prisma.TransactionClient,
	content: CatalogContent,
): Promise<string> {
	const name = cleanCatalogName(content.name);
	if (!name) return (await tx.skill.findUniqueOrThrow({ where: { id: content.id ?? "" } })).id;
	return findOrCreate(tx, "Skill", name, () =>
		tx.skill.createMany({ data: { name }, skipDuplicates: true }),
	);
}

export async function resolveCompetenceId(
	tx: Prisma.TransactionClient,
	content: CatalogContent,
): Promise<string> {
	const name = cleanCatalogName(content.name);
	if (!name) return (await tx.competence.findUniqueOrThrow({ where: { id: content.id ?? "" } })).id;
	return findOrCreate(tx, "Competence", name, () =>
		tx.competence.createMany({ data: { name }, skipDuplicates: true }),
	);
}

export async function resolveTagId(
	tx: Prisma.TransactionClient,
	content: CatalogContent,
): Promise<string> {
	const name = cleanCatalogName(content.name);
	if (!name) return (await tx.tag.findUniqueOrThrow({ where: { id: content.id ?? "" } })).id;
	return findOrCreate(tx, "Tag", name, () =>
		tx.tag.createMany({ data: { name }, skipDuplicates: true }),
	);
}
