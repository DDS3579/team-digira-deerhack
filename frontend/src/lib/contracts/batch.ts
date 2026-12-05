/**
 * Batch, event log, inspection, lab evidence, and lineage contracts.
 */

import type { BatchStatus, ReadingSource } from "./common";
import type {
  BatchMetrics,
  MoistureAnchor,
  ProcessProfile,
  WeightRecord,
} from "./process";
import type { SensorReading } from "./telemetry";

export interface Batch {
  id: string;
  status: BatchStatus;
  source: ReadingSource;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
  originDistrict?: string;
  cooperativeName?: string;
  producerRef?: string;
  dryerId?: string;
  processProfileId: string;
  operatorLabel?: string;
  notes?: string;
  parentBatchIds?: string[];
}

export interface CreateBatchInput {
  id?: string;
  source: ReadingSource;
  startImmediately?: boolean;
  originDistrict?: string;
  cooperativeName?: string;
  producerRef?: string;
  dryerId?: string;
  processProfileId?: string;
  operatorLabel?: string;
  notes?: string;
  parentBatchIds?: string[];
}

export interface UpdateBatchInput {
  status?: BatchStatus;
  originDistrict?: string;
  cooperativeName?: string;
  producerRef?: string;
  dryerId?: string;
  processProfileId?: string;
  operatorLabel?: string;
  notes?: string;
}

export type BatchEventType =
  | "batch_created"
  | "batch_started"
  | "weight_recorded"
  | "moisture_anchor_added"
  | "operator_note"
  | "inspection_recorded"
  | "alert_created"
  | "alert_acknowledged"
  | "operator_action_recorded"
  | "lab_evidence_recorded"
  | "batch_completed"
  | "lot_split"
  | "lot_merged"
  | "profile_assigned";

export interface BatchEvent {
  id: string;
  batchId: string;
  type: BatchEventType;
  ts: number;
  actor: string;
  payload: Record<string, unknown>;
  correctionOfEventId?: string;
}

export interface CreateBatchEventInput {
  type: BatchEventType;
  actor: string;
  payload: Record<string, unknown>;
  correctionOfEventId?: string;
}

export interface InspectionRecordInput {
  batchId: string;
  actor: string;
  sampleId: string;
  observations: string[];
  defectsObserved?: string[];
  extraneousMatterPct?: number;
}

export interface InspectionRecord {
  id: string;
  batchId: string;
  ts: number;
  actor: string;
  sampleId: string;
  observations: string[];
  defectsObserved?: string[];
  extraneousMatterPct?: number;
  source: "manual_entry";
}

export interface LabTestItem {
  name: string;
  value?: number | string;
  unit?: string;
  resultLabel?: string;
}

export interface LabEvidenceInput {
  batchId: string;
  labName: string;
  reportReference: string;
  tests: LabTestItem[];
  documentName?: string;
}

export interface LabEvidence {
  id: string;
  batchId: string;
  ts: number;
  labName: string;
  reportReference: string;
  tests: LabTestItem[];
  documentName?: string;
  source: "lab_result";
}

export interface BatchSummary {
  id: string;
  status: BatchStatus;
  source: ReadingSource;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
  processProfileId: string;
  latestReading: SensorReading | null;
  readingCount: number;
  latestWeightGrams: number | null;
  weightRemainingPercent: number | null;
  hasAnchor: boolean;
}

export interface BatchAggregate {
  batch: Batch;
  profile: ProcessProfile;
  readings: SensorReading[];
  weights: WeightRecord[];
  anchors: MoistureAnchor[];
  events: BatchEvent[];
  inspections: InspectionRecord[];
  labEvidence: LabEvidence[];
}

export interface BatchDetail extends BatchAggregate {
  metrics: BatchMetrics;
}

export interface LotLineageSummary {
  batchId: string;
  parentBatchIds: string[];
  childBatchIds: string[];
  lineageEvents: BatchEvent[];
}
