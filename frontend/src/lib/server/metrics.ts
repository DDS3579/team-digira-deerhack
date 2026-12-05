import type {
  BatchMetrics,
  MoistureAnchor,
  ProcessProfile,
  SensorReading,
  WeightRecord,
} from "@/lib/contracts/index";
import { computeBatchMetrics as computeDomainBatchMetrics } from "@/lib/domain";

/**
 * Server-side adapter over the domain engine (Agent 02).
 *
 * All classification, exposure, coverage, weight and moisture rules live in
 * `@/lib/domain`. The backend only selects the active anchor and forwards the
 * batch's assigned profile, so route handlers stay thin and no calculation is
 * duplicated here.
 */
export interface MetricsInput {
  batchId: string;
  profile: ProcessProfile;
  readings: readonly SensorReading[];
  weights: readonly WeightRecord[];
  anchors: readonly MoistureAnchor[];
}

/** The last recorded anchor is the one that fixes the sample basis. */
function latestAnchor(anchors: readonly MoistureAnchor[]): MoistureAnchor | null {
  if (anchors.length === 0) return null;
  return [...anchors].sort((a, b) => a.ts - b.ts)[anchors.length - 1];
}

export function computeBatchMetrics(input: MetricsInput): BatchMetrics {
  return computeDomainBatchMetrics(
    input.readings,
    input.weights,
    latestAnchor(input.anchors),
    input.profile
  );
}

// Re-exported so neighbouring services share the domain's ordering/validity rules.
export { getValidOrderedReadings as usableReadings, sortReadingsByTime } from "@/lib/domain";
