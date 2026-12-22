import { describe, expect, it } from "vitest";
import { getSectionColumnFixes } from "@/features/cv-editor/utils/sectionColumns";
import type { CvModulesInput } from "@/services/schemas/cvSave.schema";

const mod = (type: string, column: number, groupColumns: number) =>
	({ type, column, settings: { content: { groupColumns } } }) as unknown as CvModulesInput;

const group = (itemColumns: number) => ({ content: { settings: { itemColumns } } });

describe("getSectionColumnFixes", () => {
	it("ne touche à rien quand tout tient", () => {
		expect(
			getSectionColumnFixes({
				pageLayout: "OneColumnModel",
				modules: [mod("skill", 0, 3), mod("tag", 0, 2)],
				skillGroups: [group(1)],
			}),
		).toEqual([]);
	});

	it("corrige groupes et items dans une moitié de page", () => {
		expect(
			getSectionColumnFixes({
				pageLayout: "TwoColumnCenter",
				modules: [mod("skill", 0, 2), mod("tag", 1, 2)],
				skillGroups: [group(2), group(1)],
			}),
		).toEqual([
			{ path: "modules.0.settings.content.groupColumns", value: 1 },
			{ path: "datas.skillGroup.content.0.content.settings.itemColumns", value: 1 },
			{ path: "modules.1.settings.content.groupColumns", value: 1 },
		]);
	});

	it("ramène l'ancien « 4 par ligne » à 3 en pleine largeur", () => {
		expect(
			getSectionColumnFixes({
				pageLayout: "OneColumnModel",
				modules: [mod("skill", 0, 1)],
				skillGroups: [group(4)],
			}),
		).toEqual([{ path: "datas.skillGroup.content.0.content.settings.itemColumns", value: 3 }]);
	});

	it("laisse les autres sections et les valeurs absentes", () => {
		expect(
			getSectionColumnFixes({
				pageLayout: "TwoColumnCenter",
				modules: [mod("language", 0, 2)],
				skillGroups: undefined,
			}),
		).toEqual([]);
	});
});
