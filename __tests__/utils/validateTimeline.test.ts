import { describe, expect, it } from "vitest";
import { normalizeTimelineStatus, validateTimeline } from "../../src/utils/validateTimeline";

const end = new Date("2022-01-01");

describe("normalizeTimelineStatus", () => {
	it("retire « terminé » sans date de fin", () => {
		expect(normalizeTimelineStatus(null, "COMPLETED")).toBeNull();
		expect(normalizeTimelineStatus(undefined, "COMPLETED")).toBeNull();
	});

	it("garde les statuts cohérents ou explicitement choisis", () => {
		expect(normalizeTimelineStatus(end, "COMPLETED")).toBe("COMPLETED");
		expect(normalizeTimelineStatus(null, "ABANDONED")).toBe("ABANDONED");
		expect(normalizeTimelineStatus(end, undefined)).toBeNull();
	});

	it("les dates inversées restent refusées", () => {
		expect(() => validateTimeline(end, new Date("2020-01-01"))).toThrow();
	});
});
