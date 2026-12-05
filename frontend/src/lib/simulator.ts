import type {
  AnchorEntry,
  Batch,
  BatchDetail,
  SensorReading,
  WeightEntry,
} from "./contracts";
import { computeBatchMetrics } from "./physics";

export interface SimulationOptions {
  batchId?: string;
  deviceId?: string;
  startedAt?: number;
  initialWeightGrams?: number;
  includeAnchor?: boolean;
  /** Interval between readings in milliseconds (default 60s for 24h demo). */
  intervalMs?: number;
}

const DEFAULT_START_TS = 1_796_400_000_000;
const HOURS_24_MS = 24 * 60 * 60 * 1000;

/**
 * Deterministic DHT11 temperature profile (°C, capped at 50°C max) for a
 * 24-hour demonstration batch. Includes warm-up, steady Main band (45–50°C),
 * and cool-down. These values are invented for demonstration only.
 */
function simulatedTemperatureAtHour(hour: number): number {
  const ripple = Math.sin(hour * 1.7) * 0.6;

  if (hour < 1.5) {
    // Warm-up from 26°C to 46°C
    return 26 + (hour / 1.5) * 20 + ripple * 0.3;
  }
  if (hour < 20.5) {
    // Steady Main band within DHT11 50°C limit (46.5–49.5°C)
    return Math.min(49.5, 47.5 + ripple);
  }
  // Cool-down below 45°C
  const coolProgress = (hour - 20.5) / 3.5;
  return Math.max(25, 47 - coolProgress * 18);
}

/**
 * Generate a deterministic 24-hour simulated batch using the exact same
 * contract and physics calculations as LIVE data.
 * All readings carry source: "sim" and must never be mixed into a LIVE batch.
 */
export function generateSimulatedBatch(options: SimulationOptions = {}): BatchDetail {
  const batchId = options.batchId ?? "B-SIM-24H";
  const deviceId = options.deviceId ?? "alaichi-sim-01";
  const startedAt = options.startedAt ?? DEFAULT_START_TS;
  const initialWeightGrams = options.initialWeightGrams ?? 1000;
  const intervalMs = options.intervalMs ?? 60_000;
  const includeAnchor = options.includeAnchor ?? true;

  const batch: Batch = {
    id: batchId,
    source: "sim",
    startedAt,
  };

  const totalSteps = Math.floor(HOURS_24_MS / intervalMs);
  const readings: SensorReading[] = [];

  for (let i = 0; i <= totalSteps; i++) {
    const ts = startedAt + i * intervalMs;
    const hour = (i * intervalMs) / (60 * 60 * 1000);

    // Include one intentional 3-minute data gap at hour 8 to demonstrate gap tracking.
    if (hour > 8.0 && hour <= 8.05) {
      continue;
    }

    const T = Number(simulatedTemperatureAtHour(hour).toFixed(1));
    // Simulate occasional unavailable DHT11 humidity at hour 16.
    const dhtUnavailable = hour >= 16.0 && hour < 16.1;
    const RH = dhtUnavailable
      ? null
      : Number(Math.max(25, Math.min(85, 76 - hour * 1.8 + Math.cos(hour) * 2)).toFixed(1));

    readings.push({
      batchId,
      deviceId,
      seq: i + 1,
      T,
      RH,
      dhtT: null,
      ts,
      source: "sim",
    });
  }

  // Deterministic weight curve from initialWeightGrams down to ~23.5% remaining.
  const weights: WeightEntry[] = [
    { batchId, grams: initialWeightGrams, demoInput: true, ts: startedAt },
    {
      batchId,
      grams: Number((initialWeightGrams * 0.68).toFixed(1)),
      demoInput: true,
      ts: startedAt + 6 * 60 * 60 * 1000,
    },
    {
      batchId,
      grams: Number((initialWeightGrams * 0.41).toFixed(1)),
      demoInput: true,
      ts: startedAt + 14 * 60 * 60 * 1000,
    },
    {
      batchId,
      grams: Number((initialWeightGrams * 0.235).toFixed(1)),
      demoInput: true,
      ts: startedAt + 24 * 60 * 60 * 1000,
    },
  ];

  const anchor: AnchorEntry | null = includeAnchor
    ? {
        batchId,
        grams: initialWeightGrams,
        moisture: 0.8,
        ts: startedAt,
      }
    : null;

  const metrics = computeBatchMetrics(readings, weights, anchor);

  return {
    batch,
    readings,
    weights,
    anchor,
    metrics,
  };
}
