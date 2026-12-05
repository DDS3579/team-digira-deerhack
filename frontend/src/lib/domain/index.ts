import type {
  BatchMetrics,
  MoistureAnchor,
  ProcessProfile,
  SensorReading,
  WeightRecord,
} from "@/lib/contracts/index";
import { deriveBandAlerts } from "./alerts";
import { calculateTemperatureExposure } from "./exposure";
import {
  calculateAnchoredMoisture,
  calculateUnanchoredMoistureRange,
} from "./moisture";
import { DEMO_CARDAMOM_PROFILE } from "./profiles";
import {
  classifyTemperature,
  getBandStatus,
  getValidOrderedReadings,
} from "./temperature";
import { summarizeComparableWeights } from "./weight";

export * from "./profiles";
export * from "./temperature";
export * from "./coverage";
export * from "./exposure";
export * from "./weight";
export * from "./moisture";
export * from "./alerts";

export function computeBatchMetrics(
  readings: readonly SensorReading[],
  weights: readonly WeightRecord[],
  anchor: MoistureAnchor | null,
  profile: ProcessProfile = DEMO_CARDAMOM_PROFILE,
  expectedDurationMs?: number | null,
): BatchMetrics {
  const valid = getValidOrderedReadings(readings);
  const latest = valid.length > 0 ? valid[valid.length - 1] : null;
  const currentBand = latest ? classifyTemperature(latest.T, profile) : null;
  const currentBandStatus = currentBand ? getBandStatus(currentBand) : null;

  const exposure = calculateTemperatureExposure(valid, profile, expectedDurationMs);
  const alerts = deriveBandAlerts(valid, profile);
  const weightSummary = summarizeComparableWeights(
    weights,
    anchor ? anchor.sampleId : undefined,
  );

  const moistureEstimate = anchor
    ? calculateAnchoredMoisture(
        anchor,
        weightSummary.latestWeightGrams,
        weightSummary.sampleId,
      )
    : calculateUnanchoredMoistureRange(
        weightSummary.initialWeightGrams,
        weightSummary.latestWeightGrams,
      );

  return {
    profileId: profile.id,
    profileVersion: profile.version,
    currentBand,
    currentBandStatus,
    durations: exposure.durations,
    gaps: exposure.gaps,
    coverage: exposure.coverage,
    alerts,
    initialWeightGrams: weightSummary.initialWeightGrams,
    latestWeightGrams: weightSummary.latestWeightGrams,
    weightRemainingPercent: weightSummary.weightRemainingPercent,
    moistureEstimate,
  };
}
