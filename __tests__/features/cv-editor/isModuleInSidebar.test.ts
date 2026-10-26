import { describe, expect, it } from "vitest";
import { isModuleInSidebar } from "@/features/cv-editor/utils/isModuleInSidebar";

describe("isModuleInSidebar", () => {
	it("1 colonne : jamais en sidebar (column 0 par défaut)", () => {
		expect(isModuleInSidebar("OneColumnModel", 0)).toBe(false);
		expect(isModuleInSidebar(undefined, undefined)).toBe(false);
	});

	it("TwoColumnSideBar : colonne 0 = sidebar, colonne 1 = main", () => {
		expect(isModuleInSidebar("TwoColumnSideBar", 0)).toBe(true);
		expect(isModuleInSidebar("TwoColumnSideBar", undefined)).toBe(true);
		expect(isModuleInSidebar("TwoColumnSideBar", 1)).toBe(false);
	});

	it("TwoColumnCenter : pas de sidebar", () => {
		expect(isModuleInSidebar("TwoColumnCenter", 0)).toBe(false);
	});
});
