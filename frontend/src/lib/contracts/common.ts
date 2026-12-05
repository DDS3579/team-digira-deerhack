/**
 * Common provenance, status, and API envelope types for Alaichi.
 * Pure TypeScript contracts — no runtime logic, server modules, or React imports.
 */

export type ReadingSource = "live" | "sim";

export type EntrySource = "live" | "manual_entry" | "lab_result" | "simulation";

export type BatchStatus = "draft" | "active" | "completed";

export type ProcessProfileStatus = "demo_only" | "validated";

export type ProcessBand = "low" | "main" | "finish" | "over";

export type BandStatus = "amber" | "green" | "red";

export type EvidenceStatus =
  | "PROCESS_LOG_RECORDED"
  | "PROCESS_LOG_HAS_GAPS"
  | "MOISTURE_MEASURED"
  | "MOISTURE_ESTIMATED_ONLY"
  | "LAB_REPORT_ATTACHED"
  | "INSPECTION_RECORDED"
  | "BUYER_SPECIFICATION_REVIEWED"
  | "TRACEABILITY_INCOMPLETE"
  | "REVIEW_REQUIRED";

export interface HealthResponse {
  ok: true;
  service: string;
}

export interface ApiErrorResponse {
  error: string;
  details?: unknown;
}
