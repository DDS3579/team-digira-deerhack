/**
 * Process profile, temperature exposure, weight, and moisture contracts.
 */

import type { BandStatus, ProcessBand, ProcessProfileStatus } from "./common";

export interface ProcessProfile {
  id: string;
  name: string;
  version: string;
  sourceNote: string;
  status: ProcessProfileStatus;
  samplingIntervalSeconds: number;
  maxGapSeconds: number;
  bands: {
    lowMaxC: number;
    mainMinC: number;
    mainMaxC: number;
    finishMaxC: number;
  };
  staleAfterSeconds: number;
}

export interface DataGap {
  startTs: number;
  endTs: number;
  durationMinutes: number;
}

export interface BandDurations {
  lowMinutes: number;
  mainMinutes: number;
  finishMinutes: number;
  overMinutes: number;
  gapMinutes: number;
  monitoredMinutes: number;
  longestGapMinutes: number;
  minTempC: number | null;
  maxTempC: number | null;
}

export interface AlertEvent {
  ts: number;
  seq: number;
  band: ProcessBand;
  previousBand: ProcessBand | null;
  temperatureC: number;
  message: string;
}

export interface WeightRecordInput {
  batchId: string;
  grams: number;
  sampleId: string;
  sampleLabel?: string;
  demoInput: boolean;
  source?: "manual_entry" | "scale";
}

export interface WeightRecord {
  id: string;
  batchId: string;
  ts: number;
  grams: number;
  sampleId: string;
  sampleLabel?: string;
  demoInput: boolean;
  source: "manual_entry" | "scale";
}

export interface MoistureAnchorInput {
  batchId: string;
  grams: number;
  /** Fraction 0..1 (e.g. 0.80 for 80%). */
  moistureFraction: number;
  sampleId: string;
  meterLabel?: string;
  methodNote?: string;
}

export interface MoistureAnchor {
  id: string;
  batchId: string;
  ts: number;
  grams: number;
  /** Fraction 0..1 (e.g. 0.80 for 80%). */
  moistureFraction: number;
  sampleId: string;
  meterLabel?: string;
  methodNote?: string;
  source: "manual_entry";
}

export interface AnchoredMoistureEstimate {
  kind: "anchored";
  sampleId: string;
  dryMassGrams: number;
  currentMoistureFraction: number | null;
  targetWeightAt11PercentGrams: number;
  anchorGrams: number;
  anchorMoistureFraction: number;
  anchorTs: number;
  label: "ESTIMATED";
}

export interface UnanchoredMoistureEstimate {
  kind: "estimated_range";
  assumedInitialMoistureMin: 0.75;
  assumedInitialMoistureMax: 0.85;
  estimatedDryMassMinGrams: number | null;
  estimatedDryMassMaxGrams: number | null;
  estimatedMoistureMinFraction: number | null;
  estimatedMoistureMaxFraction: number | null;
  targetWeightAt11PercentMinGrams: number | null;
  targetWeightAt11PercentMaxGrams: number | null;
  label: "ESTIMATED — NO METER ANCHOR";
}

export interface UnavailableMoistureEstimate {
  kind: "unavailable";
  reason: string;
  label: "UNAVAILABLE";
}

export type MoistureEstimate =
  | AnchoredMoistureEstimate
  | UnanchoredMoistureEstimate
  | UnavailableMoistureEstimate;

export interface DataCoverage {
  validReadingCount: number;
  monitoredDurationMs: number;
  gapDurationMs: number;
  longestGapMs: number;
  /** Defined only when expectedDurationMs is explicitly provided. */
  coveragePercent: number | null;
}

export interface BatchMetrics {
  profileId: string;
  profileVersion: string;
  currentBand: ProcessBand | null;
  currentBandStatus: BandStatus | null;
  durations: BandDurations;
  gaps: DataGap[];
  coverage: DataCoverage;
  alerts: AlertEvent[];
  initialWeightGrams: number | null;
  latestWeightGrams: number | null;
  weightRemainingPercent: number | null;
  moistureEstimate: MoistureEstimate;
}
