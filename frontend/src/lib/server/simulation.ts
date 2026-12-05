import type { Batch, BatchEvent, SensorReading, WeightRecord } from "@/lib/contracts/index";
import { ApiError } from "./errors";
import { getProfile } from "./profiles";
import { mutateStore, newId } from "./storage";

/**
 * Simulated batches are generated on the server with `source: "sim"` on the
 * batch, every reading and the synthetic weights. They never write into a live
 * batch and never reuse a device id of a real device.
 */
export interface SimulationInput {
  batchId?: string;
  profileId?: string;
}

const HOUR_MS = 60 * 60 * 1000;
const INTERVAL_MS = 60_000;
const SIM_DEVICE_ID = "alaichi-sim-01";
const SIM_SAMPLE_ID = "SIM-SAMPLE-1";

function simulatedTemperatureAtHour(hour: number): number {
  const ripple = Math.sin(hour * 1.3) * 1.5;
  if (hour < 1.5) {
    // Warm-up from ambient to the main band.
    return 28 + (hour / 1.5) * 19;
  }
  if (hour < 16) {
    return 50 + ripple;
  }
  if (hour < 21) {
    return 58 + Math.sin(hour * 0.9) * 1.8;
  }
  // Cool-down after the finish phase.
  const progress = (hour - 21) / 3;
  return Math.max(38, 58 - progress * 20);
}

function simulatedRhAtHour(hour: number): number {
  return Number(Math.min(85, Math.max(25, 78 - hour * 1.7 + Math.cos(hour) * 2)).toFixed(1));
}

export async function generateSimulatedBatch(input: SimulationInput): Promise<{ batchId: string }> {
  const profile = getProfile(input.profileId);
  const batchId = input.batchId?.trim() || `B-SIM-${Date.now().toString(36).toUpperCase()}`;
  const now = Date.now();
  const startedAt = now - 24 * HOUR_MS;

  const batch: Batch = {
    id: batchId,
    status: "completed",
    source: "sim",
    createdAt: startedAt,
    startedAt,
    completedAt: now,
    processProfileId: profile.id,
    dryerId: "DEMO-KILN-01",
    cooperativeName: "Demo cooperative",
    originDistrict: "Demo district",
    notes: "Synthetic 24-hour demonstration batch. Values are invented, not field measurements.",
  };

  const totalSteps = Math.floor((24 * HOUR_MS) / INTERVAL_MS);
  const readings: SensorReading[] = [];

  for (let step = 0; step <= totalSteps; step++) {
    const ts = startedAt + step * INTERVAL_MS;
    const hour = (step * INTERVAL_MS) / HOUR_MS;

    // Deliberate nine-minute telemetry gap to exercise gap handling.
    if (hour >= 8 && hour < 8.15) {
      continue;
    }

    readings.push({
      batchId,
      deviceId: SIM_DEVICE_ID,
      seq: step + 1,
      T: Number(simulatedTemperatureAtHour(hour).toFixed(1)),
      RH: simulatedRhAtHour(hour),
      dhtT: Number((simulatedTemperatureAtHour(hour) - 12).toFixed(1)),
      ts,
      receivedAt: ts + 500,
      source: "sim",
      valid: true,
    });
  }

  const weightPlan: Array<{ hour: number; grams: number }> = [
    { hour: 0, grams: 1200 },
    { hour: 6, grams: 900 },
    { hour: 14, grams: 620 },
    { hour: 24, grams: 420 },
  ];

  const weights: WeightRecord[] = weightPlan.map((entry) => ({
    id: newId("weight"),
    batchId,
    ts: startedAt + entry.hour * HOUR_MS,
    grams: entry.grams,
    sampleId: SIM_SAMPLE_ID,
    sampleLabel: "Simulated representative sample",
    demoInput: true,
    source: "manual_entry",
  }));

  return mutateStore((store) => {
    if (store.batches.some((item) => item.id === batchId)) {
      throw new ApiError(409, `Batch "${batchId}" already exists; simulation never overwrites an existing batch`);
    }

    store.batches.push(batch);
    store.readings.push(...readings);
    store.weights.push(...weights);

    const events: BatchEvent[] = [
      {
        id: newId("evt"),
        batchId,
        type: "batch_created",
        ts: startedAt,
        actor: "simulator",
        payload: { source: "sim", processProfileId: profile.id },
      },
      {
        id: newId("evt"),
        batchId,
        type: "batch_started",
        ts: startedAt,
        actor: "simulator",
        payload: { startedAt },
      },
      ...weights.map((weight) => ({
        id: newId("evt"),
        batchId,
        type: "weight_recorded" as const,
        ts: weight.ts,
        actor: "simulator",
        payload: { grams: weight.grams, sampleId: weight.sampleId, demoInput: true },
      })),
      {
        id: newId("evt"),
        batchId,
        type: "batch_completed",
        ts: now,
        actor: "simulator",
        payload: { completedAt: now },
      },
    ];

    store.events.push(...events);
    return { batchId };
  });
}
