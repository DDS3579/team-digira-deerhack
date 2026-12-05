import type { DeviceHealth, DeviceHealthStatus, SensorReading } from "@/lib/contracts/index";
import { ApiError } from "./errors";
import { getProfile } from "./profiles";
import { readStore, type AlaichiStore } from "./storage";

/**
 * Device health describes telemetry freshness, not the physical condition of the
 * probe or kiln. Missing DHT22 data does not make the primary temperature device
 * offline.
 */
function healthStatus(ageSeconds: number | null, staleAfterSeconds: number): DeviceHealthStatus {
  if (ageSeconds === null) return "unknown";
  if (ageSeconds <= staleAfterSeconds) return "online";
  if (ageSeconds <= staleAfterSeconds * 3) return "delayed";
  return "offline";
}

/** Count skipped sequence numbers per batch without inventing readings. */
function countSequenceGaps(readings: readonly SensorReading[]): number {
  const sequencesByBatch = new Map<string, number[]>();
  for (const reading of readings) {
    const list = sequencesByBatch.get(reading.batchId) ?? [];
    list.push(reading.seq);
    sequencesByBatch.set(reading.batchId, list);
  }

  let gaps = 0;
  for (const sequences of sequencesByBatch.values()) {
    const unique = [...new Set(sequences)].sort((a, b) => a - b);
    for (let i = 1; i < unique.length; i++) {
      if (unique[i] - unique[i - 1] > 1) {
        gaps += unique[i] - unique[i - 1] - 1;
      }
    }
  }
  return gaps;
}

/**
 * Pure variant so the copilot can compute health from an in-flight store
 * mutation without re-reading (and waiting on) the write queue.
 */
export function computeDeviceHealth(store: AlaichiStore, deviceId: string): DeviceHealth {
  const readings = store.readings.filter((reading) => reading.deviceId === deviceId).sort((a, b) => a.ts - b.ts);

  const latestReading = readings.length > 0 ? readings[readings.length - 1] : null;
  const latestBatch = latestReading
    ? store.batches.find((batch) => batch.id === latestReading.batchId)
    : undefined;
  const profile = getProfile(latestBatch?.processProfileId);

  const now = Date.now();
  const ageSeconds = latestReading ? Math.max(0, (now - latestReading.ts) / 1000) : null;

  return {
    deviceId,
    status: healthStatus(ageSeconds, profile.staleAfterSeconds),
    latestReading,
    lastSeenAt: latestReading ? latestReading.ts : null,
    ageSeconds,
    totalReadings: readings.length,
    invalidReadingCount:
      readings.filter((reading) => reading.valid !== true).length +
      (store.deviceStats[deviceId]?.rejectedCount ?? 0),
    sequenceGapCount: countSequenceGaps(readings),
    duplicatePacketCount: store.deviceStats[deviceId]?.duplicateCount ?? 0,
    staleAfterSeconds: profile.staleAfterSeconds,
  };
}

export async function getDeviceHealth(deviceId: string): Promise<DeviceHealth> {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(deviceId)) {
    throw new ApiError(400, "Invalid device id");
  }

  const store = await readStore();
  return computeDeviceHealth(store, deviceId);
}
