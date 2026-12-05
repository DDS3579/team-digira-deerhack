/**
 * Typed mock adapter for P0/P1 endpoints that may not yet be implemented
 * by the backend stream. Always surface a visible SIMULATION / MOCK banner
 * when this adapter is used — never silently substitute mock data as live.
 */

import type {
  AcknowledgeRecommendationInput,
  BatchEvent,
  BatchPassport,
  CopilotRunResult,
  CreateBatchEventInput,
  DeviceHealth,
  InspectionRecord,
  InspectionRecordInput,
  LabEvidence,
  LabEvidenceInput,
  ProcessProfile,
  Recommendation,
} from "@/lib/contracts/index";

export const DEMO_PROCESS_PROFILE: ProcessProfile = {
  id: "demo-cardamom-v1",
  name: "Demo Cardamom Curing Profile",
  version: "0.1.0-demo",
  sourceNote:
    "Illustrative demonstration bands only (45-55°C main, 55-65°C finish). Requires local practitioner validation.",
  status: "demo_only",
  samplingIntervalSeconds: 10,
  maxGapSeconds: 60,
  bands: {
    lowMaxC: 45,
    mainMinC: 45,
    mainMaxC: 55,
    finishMaxC: 65,
  },
  staleAfterSeconds: 60,
};

export function createMockDeviceHealth(deviceId: string): DeviceHealth {
  return {
    deviceId,
    status: "unknown",
    latestReading: null,
    lastSeenAt: null,
    ageSeconds: null,
    totalReadings: 0,
    invalidReadingCount: 0,
    sequenceGapCount: 0,
    duplicatePacketCount: 0,
    staleAfterSeconds: DEMO_PROCESS_PROFILE.staleAfterSeconds,
  };
}

export function createMockCopilotRun(
  batchId: string,
  opts: {
    latestTempC: number | null;
    readingAgeSeconds: number | null;
    hasAnchor: boolean;
    gapMinutes: number;
  },
): CopilotRunResult {
  const now = Date.now();
  const recs: Recommendation[] = [];

  if (opts.readingAgeSeconds !== null && opts.readingAgeSeconds > 60) {
    recs.push({
      id: `rec-stale-${batchId}`,
      batchId,
      ruleId: "TELEMETRY_STALE",
      severity: "warning",
      title: "Device telemetry is stale",
      observation: `No accepted reading in the last ${Math.round(opts.readingAgeSeconds)}s.`,
      evidence: [
        {
          label: "Last reading age",
          value: `${Math.round(opts.readingAgeSeconds)}s`,
        },
      ],
      suggestedOperatorCheck:
        "Check ESP32-S3 power, Wi-Fi/serial connection, and DS18B20 probe wiring.",
      confidence: "high",
      requiresHumanConfirmation: true,
      status: "open",
      createdAt: now,
      profileId: DEMO_PROCESS_PROFILE.id,
      profileVersion: DEMO_PROCESS_PROFILE.version,
    });
  }

  if (opts.latestTempC !== null && opts.latestTempC > 65) {
    recs.push({
      id: `rec-over-${batchId}`,
      batchId,
      ruleId: "TEMP_ABOVE_PROFILE",
      severity: "critical",
      title: "Temperature above configured profile",
      observation: `Observed ${opts.latestTempC.toFixed(1)}°C exceeds finish limit (${DEMO_PROCESS_PROFILE.bands.finishMaxC}°C).`,
      evidence: [
        { label: "DS18B20", value: `${opts.latestTempC.toFixed(1)}°C`, readingTs: now },
      ],
      suggestedOperatorCheck:
        "Inspect the dryer bed and airflow according to your approved local SOP.",
      confidence: "high",
      requiresHumanConfirmation: true,
      status: "open",
      createdAt: now,
      profileId: DEMO_PROCESS_PROFILE.id,
      profileVersion: DEMO_PROCESS_PROFILE.version,
    });
  } else if (opts.latestTempC !== null && opts.latestTempC < 45) {
    recs.push({
      id: `rec-low-${batchId}`,
      batchId,
      ruleId: "TEMP_BELOW_PROFILE",
      severity: "info",
      title: "Temperature below main curing band",
      observation: `Observed ${opts.latestTempC.toFixed(1)}°C is below ${DEMO_PROCESS_PROFILE.bands.mainMinC}°C.`,
      evidence: [
        { label: "DS18B20", value: `${opts.latestTempC.toFixed(1)}°C`, readingTs: now },
      ],
      suggestedOperatorCheck:
        "Verify probe placement and check curing stage conditions per local SOP.",
      confidence: "medium",
      requiresHumanConfirmation: true,
      status: "open",
      createdAt: now,
      profileId: DEMO_PROCESS_PROFILE.id,
      profileVersion: DEMO_PROCESS_PROFILE.version,
    });
  }

  if (!opts.hasAnchor) {
    recs.push({
      id: `rec-anchor-${batchId}`,
      batchId,
      ruleId: "MOISTURE_ANCHOR_MISSING",
      severity: "warning",
      title: "Moisture meter anchor not yet recorded",
      observation:
        "No handheld moisture-meter reading is attached to this batch; moisture is estimated from assumptions only.",
      evidence: [{ label: "Moisture anchor", value: "Absent" }],
      suggestedOperatorCheck:
        "Take a representative sample, weigh it, and record a handheld moisture-meter reading.",
      confidence: "high",
      requiresHumanConfirmation: true,
      status: "open",
      createdAt: now,
      profileId: DEMO_PROCESS_PROFILE.id,
      profileVersion: DEMO_PROCESS_PROFILE.version,
    });
  }

  if (opts.gapMinutes > 1) {
    recs.push({
      id: `rec-gap-${batchId}`,
      batchId,
      ruleId: "TELEMETRY_GAPS",
      severity: "info",
      title: "Telemetry gaps detected in process log",
      observation: `${opts.gapMinutes.toFixed(1)} minutes of missing telemetry were excluded from compliant band exposure.`,
      evidence: [{ label: "Total gap time", value: `${opts.gapMinutes.toFixed(1)} min` }],
      suggestedOperatorCheck:
        "Review power/network stability before relying on continuous process duration.",
      confidence: "high",
      requiresHumanConfirmation: true,
      status: "open",
      createdAt: now,
      profileId: DEMO_PROCESS_PROFILE.id,
      profileVersion: DEMO_PROCESS_PROFILE.version,
    });
  }

  return {
    batchId,
    evaluatedAt: now,
    newRecommendations: recs,
    activeRecommendations: recs,
  };
}

export function createMockAcknowledgedRecommendation(
  id: string,
  batchId: string,
  input: AcknowledgeRecommendationInput,
): Recommendation {
  return {
    id,
    batchId,
    ruleId: "MOCK_RULE",
    severity: "info",
    title: "Operator acknowledged recommendation",
    observation: input.actionNote,
    evidence: [],
    suggestedOperatorCheck: "Recorded locally via mock adapter.",
    confidence: "medium",
    requiresHumanConfirmation: true,
    status: input.status ?? "acknowledged",
    createdAt: Date.now(),
    profileId: DEMO_PROCESS_PROFILE.id,
    profileVersion: DEMO_PROCESS_PROFILE.version,
  };
}

export function createMockBatchEvent(
  batchId: string,
  input: CreateBatchEventInput,
): BatchEvent {
  return {
    id: `evt-mock-${Date.now()}`,
    batchId,
    type: input.type,
    ts: Date.now(),
    actor: input.actor,
    payload: input.payload,
    correctionOfEventId: input.correctionOfEventId,
  };
}

export function createMockInspection(
  input: InspectionRecordInput,
): InspectionRecord {
  return {
    id: `insp-mock-${Date.now()}`,
    batchId: input.batchId,
    ts: Date.now(),
    actor: input.actor,
    sampleId: input.sampleId,
    observations: input.observations,
    defectsObserved: input.defectsObserved,
    extraneousMatterPct: input.extraneousMatterPct,
    source: "manual_entry",
  };
}

export function createMockLabEvidence(input: LabEvidenceInput): LabEvidence {
  return {
    id: `lab-mock-${Date.now()}`,
    batchId: input.batchId,
    ts: Date.now(),
    labName: input.labName,
    reportReference: input.reportReference,
    tests: input.tests,
    documentName: input.documentName,
    source: "lab_result",
  };
}

export type MockPassportStub = Pick<
  BatchPassport,
  "batchId" | "generatedAt" | "disclaimer" | "passportUrl"
>;
