import { claraDelorme } from "./claraDelorme";
import { inesMarchand } from "./inesMarchand";
import { lucasFontaine } from "./lucasFontaine";
import { sarahBenali } from "./sarahBenali";
import { thomasMercier } from "./thomasMercier";
import type { DemoProfile } from "./types";

export { buildDemoDatas, buildDemoFormValues, demoMonthToDate } from "./buildDemoFormValues";
export type { DemoProfile } from "./types";

/** Les 5 profils exemples : vente, tech, conception, santé, marketing junior. */
export const DEMO_PROFILES: readonly DemoProfile[] = [
	claraDelorme,
	thomasMercier,
	sarahBenali,
	inesMarchand,
	lucasFontaine,
];

export const DEFAULT_DEMO_PROFILE_ID = claraDelorme.id;

export function getDemoProfile(id: string): DemoProfile {
	const profile = DEMO_PROFILES.find((p) => p.id === id);
	if (!profile) throw new Error(`Profil exemple inconnu : « ${id} »`);
	return profile;
}
