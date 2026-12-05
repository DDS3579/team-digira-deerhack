import type {
  DataCoverage,
  ProcessProfile,
  SensorReading,
} from "@/lib/contracts/index";
import { getValidOrderedReadings } from "./temperature";

/**
 * Assess telemetry coverage over valid ordered readings.
 * coveragePercent is computed ONLY when expectedDurationMs > 0 is explicitly set;
 * otherwise coveragePercent is null (never invented from a guessed recipe).
 */
export function assessDataCoverage(
  readings: readonly SensorReading[],
  expectedDurationMs?: number | null,
  samplingIntervalSeconds = 10,
  maxGapSeconds = Math.max(60, samplingIntervalSeconds * 6),
): DataCoverage {
  const ordered = getValidOrderedReadings(readings);
  const maxGapMs = maxGapSeconds * 1000;

  let monitoredDurationMs = 0;
  let gapDurationMs = 0;
  let longestGapMs = 0;

  for (let i = 0; i < ordered.length - 1; i++) {
    const dtMs = ordered[i + 1].ts - ordered[i].ts;
    if (dtMs <= 0) continue;

    if (dtMs > maxGapMs) {
      gapDurationMs += dtMs;
      if (dtMs > longestGapMs) {
        longestGapMs = dtMs;
      }
    } else {
      monitoredDurationMs += dtMs;
    }
  }

  let coveragePercent: number | null = null;
  if (
    expectedDurationMs !== undefined &&
    expectedDurationMs !== null &&
    Number.isFinite(expectedDurationMs) &&
    expectedDurationMs > 0
  ) {
    // Clamp to [0, 100] so a batch running longer than expected does not report >100% coverage.
    const rawPct = (monitoredDurationMs / expectedDurationMs) * 100;
    coveragePercent = Math.max(0, Math.min(100, rawPct));
  }

  return {
    validReadingCount: ordered.length,
    monitoredDurationMs,
    gapDurationMs,
    longestGapMs,
    coveragePercent,
  };
}

export function assessProfileCoverage(
  readings: readonly SensorReading[],
  profile: ProcessProfile,
  expectedDurationMs?: number | null,
): DataCoverage {
  return assessDataCoverage(
    readings,
    expectedDurationMs,
    profile.samplingIntervalSeconds,
    profile.maxGapSeconds,
  );
}
