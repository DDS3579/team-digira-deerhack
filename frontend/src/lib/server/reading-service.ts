import type { SensorReading } from "@/lib/contracts/index";
import { ApiError } from "./errors";
import { mutateStore, readStore } from "./storage";
import type { ReadingPayload } from "./validators";

/**
 * Result of an ingestion attempt. A duplicate is reported instead of thrown so
 * the duplicate counter can be committed: throwing inside `mutateStore` would
 * discard the same mutation that increments it.
 */
export type IngestReadingResult = { reading: SensorReading } | { duplicate: true };

/**
 * Ingest a reading that the server has already validated.
 *
 * Live telemetry is only accepted for an existing, active, live batch. The
 * server assigns ts, receivedAt, source and validity; the device cannot.
 */
export async function ingestLiveReading(input: ReadingPayload): Promise<IngestReadingResult> {
  return mutateStore((store) => {
    const batch = store.batches.find((item) => item.id === input.batchId);
    if (!batch) {
      throw new ApiError(404, `Batch "${input.batchId}" not found`);
    }
    if (batch.source !== "live") {
      throw new ApiError(409, `Batch "${input.batchId}" is a simulation batch and cannot accept live readings`);
    }
    if (batch.status !== "active") {
      throw new ApiError(
        409,
        `Batch "${input.batchId}" is ${batch.status}; start the batch before recording live readings`
      );
    }

    const duplicate = store.readings.some(
      (existing) =>
        existing.batchId === input.batchId &&
        existing.deviceId === input.deviceId &&
        existing.seq === input.seq
    );

    if (duplicate) {
      const stats = (store.deviceStats[input.deviceId] ??= { duplicateCount: 0, rejectedCount: 0 });
      stats.duplicateCount += 1;
      return { duplicate: true };
    }

    const now = Date.now();
    const reading: SensorReading = {
      batchId: input.batchId,
      deviceId: input.deviceId,
      seq: input.seq,
      T: input.T,
      RH: input.RH,
      dhtT: input.dhtT,
      ts: now,
      receivedAt: now,
      source: "live",
      valid: true,
    };

    store.readings.push(reading);
    return { reading };
  });
}

/**
 * Count a rejected device payload for the device health summary. Rejections are
 * counted, never stored as readings, so missing data stays missing.
 */
export async function recordRejectedReading(deviceId: string): Promise<void> {
  await mutateStore((store) => {
    const stats = (store.deviceStats[deviceId] ??= { duplicateCount: 0, rejectedCount: 0 });
    stats.rejectedCount += 1;
  });
}

export async function listDeviceReadings(deviceId: string): Promise<SensorReading[]> {
  const store = await readStore();
  return store.readings.filter((reading) => reading.deviceId === deviceId).sort((a, b) => a.ts - b.ts);
}
