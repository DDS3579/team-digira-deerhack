/**
 * Sensor reading and device health contracts for ESP32-S3 telemetry.
 */

import type { ReadingSource } from "./common";

/**
 * Payload sent by ESP32-S3 (or serial bridge) to POST /api/readings.
 * Device never sends ts, receivedAt, source, or valid.
 */
export interface SensorReadingInput {
  batchId: string;
  deviceId: string;
  seq: number;
  /** Primary DS18B20 temperature in Celsius. */
  T: number;
  /** DHT22 relative humidity in percent (0-100), or null when unavailable. */
  RH: number | null;
  /** DHT22 secondary temperature in Celsius, or null when unavailable. */
  dhtT: number | null;
}

/**
 * Stored sensor reading after the server assigns authoritative timestamps,
 * provenance source, and validity flag.
 */
export interface SensorReading extends SensorReadingInput {
  /** Authoritative server Unix epoch timestamp in milliseconds. */
  ts: number;
  /** Server receipt timestamp in epoch milliseconds. */
  receivedAt: number;
  /** Assigned by server based on endpoint, never trusted from device. */
  source: ReadingSource;
  valid: boolean;
}

export type DeviceHealthStatus = "online" | "delayed" | "offline" | "unknown";

export interface DeviceHealth {
  deviceId: string;
  status: DeviceHealthStatus;
  latestReading: SensorReading | null;
  lastSeenAt: number | null;
  ageSeconds: number | null;
  totalReadings: number;
  invalidReadingCount: number;
  sequenceGapCount: number;
  duplicatePacketCount: number;
  staleAfterSeconds: number;
}
