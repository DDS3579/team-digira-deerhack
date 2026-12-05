import type {
  BatchAggregate,
  BatchMetrics,
  BatchPassport,
  ProcessProfile,
  Recommendation,
} from "@/lib/contracts/index";
import { getEvidenceStatuses } from "./evidence";
import { buildLotLineageSummary } from "./lineage";

export const PASSPORT_DISCLAIMER =
  "Decision-support and traceability record. Not a food-safety test, export certificate, or quality certification.";

/**
 * Assemble a complete, non-certifying BatchPassport evidence bundle.
 */
export function buildBatchPassport(
  batchAggregate: BatchAggregate,
  profile: ProcessProfile,
  metrics: BatchMetrics,
  recommendations: Recommendation[] = [],
  nowTs = Date.now(),
  basePath = "/card",
): BatchPassport {
  const { batch } = batchAggregate;
  const deviceIds = Array.from(
    new Set(batchAggregate.readings.map((r) => r.deviceId).filter(Boolean)),
  );
  const lineage = buildLotLineageSummary(batchAggregate);
  const { statuses, missingEvidenceWarnings } = getEvidenceStatuses(
    batchAggregate,
    profile,
    metrics,
    recommendations,
  );

  return {
    batchId: batch.id,
    status: batch.status,
    source: batch.source,
    createdAt: batch.createdAt,
    startedAt: batch.startedAt,
    completedAt: batch.completedAt,
    originDistrict: batch.originDistrict,
    cooperativeName: batch.cooperativeName,
    producerRef: batch.producerRef,
    dryerId: batch.dryerId,
    deviceIds,
    profile,
    metrics,
    weights: batchAggregate.weights,
    anchors: batchAggregate.anchors,
    recommendations,
    events: batchAggregate.events,
    inspections: batchAggregate.inspections,
    labEvidence: batchAggregate.labEvidence,
    lineage,
    evidenceStatuses: statuses,
    missingEvidenceWarnings,
    generatedAt: nowTs,
    passportUrl: `${basePath}/${encodeURIComponent(batch.id)}`,
    disclaimer: PASSPORT_DISCLAIMER,
  };
}
