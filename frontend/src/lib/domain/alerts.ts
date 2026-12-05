import type {
  AlertEvent,
  MoistureAnchor,
  ProcessBand,
  ProcessProfile,
  SensorReading,
  WeightRecord,
} from "@/lib/contracts/index";
import { classifyTemperature, getValidOrderedReadings, sortReadingsByTime } from "./temperature";
import { sortWeightsByTime } from "./weight";

export interface RepeatedBandDetection {
  triggered: boolean;
  band: ProcessBand;
  consecutiveCount: number;
  matchingReadings: SensorReading[];
}

/**
 * Pure detector for N consecutive valid readings in a target process band.
 */
export function detectRepeatedBand(
  readings: readonly SensorReading[],
  profile: ProcessProfile,
  targetBand: ProcessBand,
  requiredConsecutive = 3,
): RepeatedBandDetection {
  const valid = getValidOrderedReadings(readings);
  let streak: SensorReading[] = [];

  for (let i = 0; i < valid.length; i++) {
    const r = valid[i];
    if (classifyTemperature(r.T, profile) === targetBand) {
      streak.push(r);
    } else {
      streak = [];
    }
  }

  return {
    triggered: streak.length >= requiredConsecutive,
    band: targetBand,
    consecutiveCount: streak.length,
    matchingReadings: streak,
  };
}

export interface TemperatureJumpEvent {
  prevReading: SensorReading;
  nextReading: SensorReading;
  deltaC: number;
}

/**
 * Detect implausible single-step temperature jumps exceeding maxJumpC.
 */
export function detectTemperatureJumps(
  readings: readonly SensorReading[],
  maxJumpC: number,
): TemperatureJumpEvent[] {
  const valid = getValidOrderedReadings(readings);
  const jumps: TemperatureJumpEvent[] = [];

  for (let i = 0; i < valid.length - 1; i++) {
    const prev = valid[i];
    const next = valid[i + 1];
    const deltaC = Math.abs(next.T - prev.T);
    if (deltaC > maxJumpC) {
      jumps.push({ prevReading: prev, nextReading: next, deltaC });
    }
  }

  return jumps;
}

export interface InvalidReadingSummary {
  totalCount: number;
  invalidCount: number;
  invalidReadings: SensorReading[];
}

export function detectInvalidReadings(
  readings: readonly SensorReading[],
): InvalidReadingSummary {
  const invalidReadings = readings.filter(
    (r) => !r.valid || !Number.isFinite(r.T),
  );
  return {
    totalCount: readings.length,
    invalidCount: invalidReadings.length,
    invalidReadings,
  };
}

export interface SequenceGap {
  deviceId: string;
  fromSeq: number;
  toSeq: number;
  missingCount: number;
}

export function detectSequenceGaps(
  readings: readonly SensorReading[],
): SequenceGap[] {
  const ordered = sortReadingsByTime(readings);
  const lastSeqByDevice = new Map<string, number>();
  const gaps: SequenceGap[] = [];

  for (let i = 0; i < ordered.length; i++) {
    const r = ordered[i];
    const prevSeq = lastSeqByDevice.get(r.deviceId);
    if (prevSeq !== undefined && r.seq > prevSeq + 1) {
      gaps.push({
        deviceId: r.deviceId,
        fromSeq: prevSeq,
        toSeq: r.seq,
        missingCount: r.seq - prevSeq - 1,
      });
    }
    if (prevSeq === undefined || r.seq > prevSeq) {
      lastSeqByDevice.set(r.deviceId, r.seq);
    }
  }

  return gaps;
}

export interface StaleTelemetryStatus {
  isStale: boolean;
  hasReadings: boolean;
  lastReadingTs: number | null;
  ageSeconds: number | null;
}

export function detectStaleTelemetry(
  readings: readonly SensorReading[],
  nowTs: number,
  staleAfterSeconds: number,
): StaleTelemetryStatus {
  const valid = getValidOrderedReadings(readings);
  if (valid.length === 0) {
    return {
      isStale: true,
      hasReadings: false,
      lastReadingTs: null,
      ageSeconds: null,
    };
  }
  const lastTs = valid[valid.length - 1].ts;
  const ageSeconds = Math.max(0, (nowTs - lastTs) / 1000);
  return {
    isStale: ageSeconds > staleAfterSeconds,
    hasReadings: true,
    lastReadingTs: lastTs,
    ageSeconds,
  };
}

export interface WeightAnomalySummary {
  hasMismatchedSamples: boolean;
  distinctSampleIds: string[];
  hasSharpIncrease: boolean;
}

export function detectWeightAnomalies(
  weights: readonly WeightRecord[],
  anchor?: MoistureAnchor | null,
): WeightAnomalySummary {
  const ordered = sortWeightsByTime(weights).filter(
    (w) => Number.isFinite(w.grams) && w.grams > 0,
  );
  const sampleIds = new Set<string>(ordered.map((w) => w.sampleId));
  if (anchor) {
    sampleIds.add(anchor.sampleId);
  }

  let hasSharpIncrease = false;
  const lastBySample = new Map<string, number>();
  for (let i = 0; i < ordered.length; i++) {
    const w = ordered[i];
    const prev = lastBySample.get(w.sampleId);
    if (prev !== undefined && w.grams > prev * 1.15) {
      hasSharpIncrease = true;
    }
    lastBySample.set(w.sampleId, w.grams);
  }

  return {
    hasMismatchedSamples: sampleIds.size > 1,
    distinctSampleIds: Array.from(sampleIds),
    hasSharpIncrease,
  };
}

/**
 * Derive timeline AlertEvent entries for band transitions (3 consecutive readings).
 */
export function deriveBandAlerts(
  readings: readonly SensorReading[],
  profile: ProcessProfile,
  requiredConsecutive = 3,
): AlertEvent[] {
  const valid = getValidOrderedReadings(readings);
  const alerts: AlertEvent[] = [];

  let hasWarmedPastLow = false;
  let lastNotifiedBand: ProcessBand | null = null;
  let streakBand: ProcessBand | null = null;
  let streakCount = 0;

  for (let i = 0; i < valid.length; i++) {
    const r = valid[i];
    const band = classifyTemperature(r.T, profile);
    if (band !== "low") {
      hasWarmedPastLow = true;
    }

    if (band === streakBand) {
      streakCount += 1;
    } else {
      streakBand = band;
      streakCount = 1;
    }

    if (streakCount === requiredConsecutive && band !== lastNotifiedBand) {
      if (band === "low" && !hasWarmedPastLow) {
        continue;
      }
      alerts.push({
        ts: r.ts,
        seq: r.seq,
        band,
        previousBand: lastNotifiedBand,
        temperatureC: r.T,
        message: `${band.toUpperCase()} band (${r.T.toFixed(1)}°C)`,
      });
      lastNotifiedBand = band;
    }
  }

  return alerts;
}
