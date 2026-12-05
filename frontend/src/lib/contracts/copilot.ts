/**
 * Deterministic Process Copilot contracts.
 * All recommendations are advisory; no actuator path exists in this sprint.
 */

import type { Batch, BatchEvent } from "./batch";
import type { BatchMetrics, MoistureAnchor, ProcessProfile, WeightRecord } from "./process";
import type { DeviceHealth, SensorReading } from "./telemetry";

export type RecommendationSeverity = "info" | "warning" | "critical";

export type RecommendationConfidence = "high" | "medium" | "low";

export type RecommendationStatus = "open" | "acknowledged" | "dismissed";

export interface RecommendationEvidence {
  label: string;
  value: string;
  readingTs?: number;
}

export interface Recommendation {
  id: string;
  batchId: string;
  ruleId: string;
  severity: RecommendationSeverity;
  title: string;
  observation: string;
  evidence: RecommendationEvidence[];
  suggestedOperatorCheck: string;
  confidence: RecommendationConfidence;
  requiresHumanConfirmation: true;
  status: RecommendationStatus;
  createdAt: number;
  profileId: string;
  profileVersion: string;
}

export interface CopilotContext {
  batch: Batch;
  profile: ProcessProfile;
  readings: SensorReading[];
  metrics: BatchMetrics;
  deviceHealth: DeviceHealth | null;
  weights: WeightRecord[];
  anchors: MoistureAnchor[];
  events: BatchEvent[];
  existingRecommendations: Recommendation[];
  nowTs: number;
}

export interface CopilotRunRequest {
  batchId: string;
}

export interface CopilotRunResult {
  batchId: string;
  evaluatedAt: number;
  newRecommendations: Recommendation[];
  activeRecommendations: Recommendation[];
}

export interface AcknowledgeRecommendationInput {
  actor: string;
  actionNote: string;
  status?: "acknowledged" | "dismissed";
}
