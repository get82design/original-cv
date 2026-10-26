import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_PROFILES } from "@/features/models-list/demoProfiles";
import {
	DEMO_PHOTO_SOURCES,
	type DemoPhotoSource,
	photoSourcesToComplete,
} from "@/features/models-list/demoProfiles/photoSources";

describe("registre de provenance des photos exemples", () => {
	it("a exactement une entrée par profil exemple", () => {
		const ids = DEMO_PHOTO_SOURCES.map((s) => s.profileId).sort();
		expect(ids).toEqual(DEMO_PROFILES.map((p) => p.id).sort());
	});

	it("référence des fichiers qui existent dans public/", () => {
		for (const profile of DEMO_PROFILES) {
			expect(profile.photo, profile.id).toMatch(/^\/assets\/demo-profiles\/.+\.(jpe?g|png|webp)$/);
			expect(existsSync(path.join(process.cwd(), "public", profile.photo)), profile.photo).toBe(
				true,
			);
		}
	});

	it("exige l’outil dès que la provenance est renseignée, et une date valide si elle est donnée", () => {
		for (const source of DEMO_PHOTO_SOURCES) {
			if (source.origin === "a-renseigner") continue;
			expect(source.tool?.trim(), `${source.profileId}.tool`).toBeTruthy();
			if (source.obtainedAt) {
				expect(source.obtainedAt, source.profileId).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			}
		}
	});
});

describe("photoSourcesToComplete", () => {
	const complete: DemoPhotoSource = {
		profileId: "a",
		origin: "ia",
		tool: "Outil v1",
		obtainedAt: "2026-10-25",
		licence: "CGU du 2026-10-25",
		proof: "docs-prives/cgu.pdf",
	};

	it("signale une provenance à renseigner", () => {
		expect(photoSourcesToComplete([{ profileId: "a", origin: "a-renseigner" }])).toHaveLength(1);
	});

	it("signale un justificatif incomplet", () => {
		expect(photoSourcesToComplete([{ ...complete, proof: " " }])).toHaveLength(1);
		const { licence: _licence, ...withoutLicence } = complete;
		expect(photoSourcesToComplete([withoutLicence])).toHaveLength(1);
	});

	it("ne signale pas une entrée complète", () => {
		expect(photoSourcesToComplete([complete])).toEqual([]);
	});
});
