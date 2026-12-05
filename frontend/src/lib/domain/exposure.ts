import type {
  BandDurations,
  DataCoverage,
  DataGap,
  ProcessProfile,
  SensorReading,
} from "@/lib/contracts/index";
import { assessProfileCoverage } from "./coverage";
import { classifyTemperature, getValidOrderedReadings } from "./temperature";

export interface TemperatureExposureResult {
  durations: BandDurations;
  gaps: DataGap[];
  coverage: DataCoverage;
  firstReadingTs: number | null;
  lastReadingTs: number | null;
}

/**
 * Attribute elapsed time between consecutive valid readings to the previous
 * reading's band only when dt <= profile.maxGapSeconds.
 * Longer intervals are recorded as gaps and never interpolated.
 */
export function calculateTemperatureExposure(
  readings: readonly SensorReading[],
  profile: ProcessProfile,
  expectedDurationMs?: number | null,
): TemperatureExposureResult {
  const ordered = getValidOrderedReadings(readings);
  const maxGapMs = profile.maxGapSeconds * 1000;

  let lowMs = 0;
  let mainMs = 0;
  let finishMs = 0;
  let overMs = 0;
  let gapMs = 0;
  let longestGapMs = 0;
  let minTempC: number | null = null;
  let maxTempC: number | null = null;
  const gaps: DataGap[] = [];

  for (let i = 0; i < ordered.length; i++) {
    const current = ordered[i];
    if (minTempC === null || current.T < minTempC) {
      minTempC = current.T;
    }
    if (maxTempC === null || current.T > maxTempC) {
      maxTempC = current.T;
    }

    if (i === ordered.length - 1) {
      continue;
    }

    const next = ordered[i + 1];
    const dtMs = next.ts - current.ts;
    if (dtMs <= 0) {
      continue;
    }

    if (dtMs > maxGapMs) {
      gapMs += dtMs;
      if (dtMs > longestGapMs) {
        longestGapMs = dtMs;
      }
      gaps.push({
        startTs: current.ts,
        endTs: next.ts,
        durationMinutes: dtMs / 60_000,
      });
      continue;
    }

    const band = classifyTemperature(current.T, profile);
    if (band === "low") {
      lowMs += dtMs;
    } else if (band === "main") {
      mainMs += dtMs;
    } else if (band === "finish") {
      finishMs += dtMs;
    } else {
      overMs += dtMs;
    }
  }

  const monitoredMs = lowMs + mainMs + finishMs + overMs;
  const coverage = assessProfileCoverage(ordered, profile, expectedDurationMs);

  return {
    durations: {
      lowMinutes: lowMs / 60_000,
      mainMinutes: mainMs / 60_000,
      finishMinutes: finishMs / 60_000,
      overMinutes: overMs / 60_000,
      gapMinutes: gapMs / 60_000,
      monitoredMinutes: monitoredMs / 60_000,
      longestGapMinutes: longestGapMs / 60_000,
      minTempC,
      maxTempC,
    },
    gaps,
    coverage,
    firstReadingTs: ordered.length > 0 ? ordered[0].ts : null,
    lastReadingTs: ordered.length > 0 ? ordered[ordered.length - 1].ts : null,
  };
}
