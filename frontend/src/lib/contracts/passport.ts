/**
 * Batch passport and traceability evidence bundle contracts.
 */

import type { BatchStatus, EvidenceStatus, ReadingSource } from "./common";
import type { BatchEvent, InspectionRecord, LabEvidence, LotLineageSummary } from "./batch";
import type { Recommendation } from "./copilot";
import type { BatchMetrics, MoistureAnchor, ProcessProfile, WeightRecord } from "./process";

export interface PassportDisclaimer {
  text: "Decision-support and traceability record. Not a food-safety test, export certificate, or quality certification.";
}

export interface BatchPassport {
  batchId: string;
  status: BatchStatus;
  source: ReadingSource;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
  originDistrict?: string;
  cooperativeName?: string;
  producerRef?: string;
  dryerId?: string;
  deviceIds: string[];
  profile: ProcessProfile;
  metrics: BatchMetrics;
  weights: WeightRecord[];
  anchors: MoistureAnchor[];
  recommendations: Recommendation[];
  events: BatchEvent[];
  inspections: InspectionRecord[];
  labEvidence: LabEvidence[];
  lineage: LotLineageSummary;
  evidenceStatuses: EvidenceStatus[];
  missingEvidenceWarnings: string[];
  generatedAt: number;
  passportUrl: string;
  disclaimer: string;
}
