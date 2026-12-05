import type {
  BatchAggregate,
  BatchMetrics,
  EvidenceStatus,
  ProcessProfile,
  Recommendation,
} from "@/lib/contracts/index";

export interface EvidenceAssessment {
  statuses: EvidenceStatus[];
  missingEvidenceWarnings: string[];
}

/**
 * Evaluate explicit, non-certifying evidence statuses for a batch.
 * Never outputs "export approved" or "food safe".
 */
export function getEvidenceStatuses(
  aggregate: BatchAggregate,
  profile: ProcessProfile,
  metrics?: BatchMetrics,
  recommendations: Recommendation[] = [],
): EvidenceAssessment {
  const statuses: EvidenceStatus[] = [];
  const missingEvidenceWarnings: string[] = [];

  const validReadings = aggregate.readings.filter(
    (r) => r.valid && Number.isFinite(r.T),
  );
  if (validReadings.length > 0) {
    statuses.push("PROCESS_LOG_RECORDED");
  } else {
    missingEvidenceWarnings.push("No valid primary temperature readings recorded.");
  }

  const hasGaps =
    (metrics?.durations.gapMinutes ?? 0) > 0 || (metrics?.gaps.length ?? 0) > 0;
  if (hasGaps) {
    statuses.push("PROCESS_LOG_HAS_GAPS");
    missingEvidenceWarnings.push(
      `Process log contains ${metrics?.durations.gapMinutes.toFixed(1) ?? "0"} minutes of excluded telemetry gaps.`,
    );
  }

  if (aggregate.weights.length === 0) {
    missingEvidenceWarnings.push("No batch or sample weight records entered.");
  }

  if (aggregate.anchors.length > 0) {
    statuses.push("MOISTURE_MEASURED");
  } else {
    statuses.push("MOISTURE_ESTIMATED_ONLY");
    missingEvidenceWarnings.push(
      "No handheld moisture-meter anchor recorded; moisture is an assumption-based estimate only.",
    );
  }

  if (aggregate.inspections.length > 0) {
    statuses.push("INSPECTION_RECORDED");
  } else {
    missingEvidenceWarnings.push("No manual physical inspection record attached.");
  }

  if (aggregate.labEvidence.length > 0) {
    statuses.push("LAB_REPORT_ATTACHED");
  } else {
    missingEvidenceWarnings.push(
      "No laboratory report metadata attached (required for volatile oil, PAH, or contaminant claims).",
    );
  }

  const hasBuyerReview = aggregate.events.some(
    (e) => e.payload?.buyerSpecReviewed === true,
  );
  if (hasBuyerReview) {
    statuses.push("BUYER_SPECIFICATION_REVIEWED");
  }

  const { batch } = aggregate;
  if (!batch.originDistrict && !batch.cooperativeName && !batch.producerRef) {
    statuses.push("TRACEABILITY_INCOMPLETE");
    missingEvidenceWarnings.push(
      "Origin district, cooperative, or producer reference is not recorded.",
    );
  }

  const hasOpenRecommendations = recommendations.some((r) => r.status === "open");
  const hasOverTemp = (metrics?.durations.overMinutes ?? 0) > 0;
  if (
    profile.status === "demo_only" ||
    hasOpenRecommendations ||
    hasOverTemp ||
    aggregate.anchors.length === 0
  ) {
    statuses.push("REVIEW_REQUIRED");
  }

  return { statuses, missingEvidenceWarnings };
}
