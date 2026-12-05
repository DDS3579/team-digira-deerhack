import type {
  BandStatus,
  ProcessBand,
  ProcessProfile,
  SensorReading,
} from "@/lib/contracts/index";

/**
 * Classify a primary temperature (°C) against an assigned ProcessProfile.
 * Boundaries:
 *   low:    T < lowMaxC (default < 45)
 *   main:   mainMinC <= T <= mainMaxC (default 45..55)
 *   finish: mainMaxC < T <= finishMaxC (default >55..65)
 *   over:   T > finishMaxC (default > 65)
 */
export function classifyTemperature(
  temperatureC: number,
  profile: ProcessProfile,
): ProcessBand {
  const { lowMaxC, mainMaxC, finishMaxC } = profile.bands;
  if (temperatureC < lowMaxC) {
    return "low";
  }
  if (temperatureC <= mainMaxC) {
    return "main";
  }
  if (temperatureC <= finishMaxC) {
    return "finish";
  }
  return "over";
}

export function getBandStatus(band: ProcessBand): BandStatus {
  if (band === "main") return "green";
  if (band === "over") return "red";
  return "amber";
}

/**
 * Sort readings by ascending timestamp (and sequence number as tie-breaker)
 * without mutating the input array.
 */
export function sortReadingsByTime(
  readings: readonly SensorReading[],
): SensorReading[] {
  return [...readings].sort((a, b) => {
    if (a.ts !== b.ts) return a.ts - b.ts;
    return a.seq - b.seq;
  });
}

/**
 * Filter to valid readings with finite primary temperature and deduplicate
 * identical (deviceId, batchId, seq) packets, keeping the earliest receipt.
 */
export function getValidOrderedReadings(
  readings: readonly SensorReading[],
): SensorReading[] {
  const ordered = sortReadingsByTime(readings);
  const seenPackets = new Set<string>();
  const valid: SensorReading[] = [];

  for (let i = 0; i < ordered.length; i++) {
    const r = ordered[i];
    if (!r.valid || !Number.isFinite(r.T)) {
      continue;
    }
    const packetKey = `${r.deviceId}::${r.batchId}::${r.seq}`;
    if (seenPackets.has(packetKey)) {
      continue;
    }
    seenPackets.add(packetKey);
    valid.push(r);
  }

  return valid;
}
