/**
 * Shared API and domain contracts for Alaichi.
 *
 * Source of truth: Context.md Section 6 (Locked API contract) & Section 7.
 * Do not rename batchId, deviceId, seq, T, RH, dhtT, ts, source, grams,
 * demoInput, or moisture without coordinating with Person 3 and Person 4.
 */

export type DataSource = "live" | "sim";

export type TemperatureBand = "low" | "main" | "final" | "over";

export type BandStatus = "amber" | "green" | "red";

/**
 * Payload sent by ESP32-S3 (or serial bridge) to POST /api/readings.
 */
export interface SensorReadingInput {
  batchId: string;
  deviceId: string;
  seq: number;
  /** Primary DHT11 temperature in °C (sensor max 50°C). */
  T: number;
  /** DHT11 relative humidity in % (0–100), or null when unavailable. */
  RH: number | null;
  /** Optional secondary temperature in °C, or null when only DHT11 is used. */
  dhtT: number | null;
}

/**
 * Stored sensor reading after the server adds authoritative ts and source.
 */
export interface SensorReading extends SensorReadingInput {
  /** Authoritative server Unix epoch timestamp in milliseconds. */
  ts: number;
  source: DataSource;
}

/**
 * Payload sent to POST /api/weights.
 */
export interface WeightEntryInput {
  batchId: string;
  grams: number;
  demoInput: boolean;
}

/**
 * Stored weight entry with server-assigned timestamp.
 */
export interface WeightEntry extends WeightEntryInput {
  ts: number;
}

/**
 * Payload sent to POST /api/anchor.
 * moisture must be a fraction from 0 to 1 (e.g. 0.80 for 80%).
 */
export interface AnchorEntryInput {
  batchId: string;
  grams: number;
  moisture: number;
}

/**
 * Stored handheld moisture-meter anchor with server-assigned timestamp.
 */
export interface AnchorEntry extends AnchorEntryInput {
  ts: number;
}

/**
 * Payload sent to POST /api/batches.
 */
export interface CreateBatchInput {
  id: string;
  source: DataSource;
}

export interface Batch {
  id: string;
  source: DataSource;
  startedAt: number;
}

export interface DataGap {
  startTs: number;
  endTs: number;
  durationMinutes: number;
}

export interface BandDurations {
  lowMinutes: number;
  mainMinutes: number;
  finalMinutes: number;
  overMinutes: number;
  gapMinutes: number;
  maxTempC: number | null;
}

export interface AlertEvent {
  ts: number;
  seq: number;
  band: TemperatureBand;
  previousBand: TemperatureBand | null;
  temperatureC: number;
  message: string;
}

export interface AnchoredMoistureEstimate {
  kind: "anchored";
  dryMassGrams: number;
  currentMoistureFraction: number | null;
  targetWeightAt11PercentGrams: number;
  anchorGrams: number;
  anchorMoistureFraction: number;
  anchorTs: number;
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

export interface InvalidMoistureEstimate {
  kind: "invalid";
  reason: string;
}

export type MoistureEstimate =
  | AnchoredMoistureEstimate
  | UnanchoredMoistureEstimate
  | InvalidMoistureEstimate;

export interface BatchMetrics {
  currentBand: TemperatureBand | null;
  currentBandStatus: BandStatus | null;
  durations: BandDurations;
  gaps: DataGap[];
  alerts: AlertEvent[];
  initialWeightGrams: number | null;
  latestWeightGrams: number | null;
  weightRemainingPercent: number | null;
  moistureEstimate: MoistureEstimate;
}

export interface BatchSummary {
  id: string;
  source: DataSource;
  startedAt: number;
  latestReading: SensorReading | null;
  readingCount: number;
  latestWeightGrams: number | null;
  weightRemainingPercent: number | null;
  hasAnchor: boolean;
}

export interface BatchDetail {
  batch: Batch;
  readings: SensorReading[];
  weights: WeightEntry[];
  anchor: AnchorEntry | null;
  metrics: BatchMetrics;
}

export interface HealthResponse {
  ok: true;
  service: string;
}

export interface ApiErrorResponse {
  error: string;
  details?: unknown;
}
