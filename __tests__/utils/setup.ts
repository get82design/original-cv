import { afterAll, beforeAll, beforeEach } from "vitest";
import { disconnectTestDB, ensureCatalogIndexes, resetTestDB } from "./database";

beforeAll(async () => {
	await resetTestDB();
	await ensureCatalogIndexes();
});

beforeEach(async () => {
	await resetTestDB();
});

afterAll(async () => {
	await disconnectTestDB();
});
