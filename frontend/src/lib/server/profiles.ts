import type { ProcessProfile } from "@/lib/contracts/index";
import { DEMO_CARDAMOM_PROFILE, getProcessProfile } from "@/lib/domain";

/**
 * Profile definitions belong to the domain engine (Agent 02). The backend only
 * resolves which profile a batch is assigned to; it never redefines thresholds.
 */
export const DEFAULT_PROFILE_ID = DEMO_CARDAMOM_PROFILE.id;

export function getProfile(profileId?: string | null): ProcessProfile {
  return getProcessProfile(profileId ?? undefined);
}

export const DEMO_PROFILE: ProcessProfile = DEMO_CARDAMOM_PROFILE;
