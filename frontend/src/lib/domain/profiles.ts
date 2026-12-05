import type { ProcessProfile } from "@/lib/contracts/index";

/**
 * Illustrative demonstration profile only.
 * Not a universal Nepal standard or validated production recipe.
 */
export const DEMO_CARDAMOM_PROFILE: ProcessProfile = {
  id: "demo-cardamom-v1",
  name: "Demo Cardamom Curing Profile",
  version: "0.1.0-demo",
  sourceNote:
    "Illustrative demonstration bands (45-55°C main, 55-65°C finish) derived from literature ranges. Requires local practitioner and dryer validation before production use.",
  status: "demo_only",
  samplingIntervalSeconds: 10,
  maxGapSeconds: 60,
  bands: {
    lowMaxC: 45,
    mainMinC: 45,
    mainMaxC: 55,
    finishMaxC: 65,
  },
  staleAfterSeconds: 60,
};

export function getProcessProfile(profileId?: string): ProcessProfile {
  if (!profileId || profileId === DEMO_CARDAMOM_PROFILE.id) {
    return DEMO_CARDAMOM_PROFILE;
  }
  // Until a profile registry exists, return the demo profile with its explicit demo_only status.
  return DEMO_CARDAMOM_PROFILE;
}
