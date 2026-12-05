import type {
  BatchEvent,
  CopilotContext,
  CopilotRunResult,
  Recommendation,
  RecommendationSeverity,
} from "@/lib/contracts/index";
import {
  evaluateBelowProfileRule,
  evaluateDataGapsRule,
  evaluateDemoProfileRule,
  evaluateEvidenceIncompleteRule,
  evaluateMoistureMissingRule,
  evaluateOverProfileRule,
  evaluatePrimarySensorUnavailableRule,
  evaluateTelemetryStaleRule,
  evaluateWeightInconsistencyRule,
} from "./rules";

const SEVERITY_RANK: Record<RecommendationSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

function sortRecommendations(recs: Recommendation[]): Recommendation[] {
  return [...recs].sort((a, b) => {
    if (a.status === "open" && b.status !== "open") return -1;
    if (a.status !== "open" && b.status === "open") return 1;
    const sevDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return b.createdAt - a.createdAt;
  });
}

/**
 * Deterministic supervisory agent: Observe -> Assess -> Prioritize -> Recommend.
 * Performs no network calls, no direct storage writes, and no physical actuation.
 * Deduplicates against already-open recommendations with the same ruleId.
 */
export function runProcessCopilot(context: CopilotContext): CopilotRunResult {
  const candidates: Array<Recommendation | null> = [
    evaluateOverProfileRule(context),
    evaluatePrimarySensorUnavailableRule(context),
    evaluateTelemetryStaleRule(context),
    evaluateBelowProfileRule(context),
    evaluateWeightInconsistencyRule(context),
    evaluateMoistureMissingRule(context),
    evaluateDataGapsRule(context),
    evaluateDemoProfileRule(context),
    evaluateEvidenceIncompleteRule(context),
  ];

  const openRuleIds = new Set(
    context.existingRecommendations
      .filter((r) => r.status === "open")
      .map((r) => r.ruleId),
  );

  const newRecommendations: Recommendation[] = [];
  for (let i = 0; i < candidates.length; i++) {
    const rec = candidates[i];
    if (!rec) continue;
    if (openRuleIds.has(rec.ruleId)) {
      continue;
    }
    openRuleIds.add(rec.ruleId);
    newRecommendations.push(rec);
  }

  const activeRecommendations = sortRecommendations([
    ...context.existingRecommendations,
    ...newRecommendations,
  ]);

  return {
    batchId: context.batch.id,
    evaluatedAt: context.nowTs,
    newRecommendations,
    activeRecommendations,
  };
}

export interface AcknowledgementCommand {
  recommendationId: string;
  status: "acknowledged" | "dismissed";
  actor: string;
  actionNote: string;
  events: Omit<BatchEvent, "id">[];
}

/**
 * Create an acknowledgement & operator-action command for the backend to persist.
 * Acknowledgement records the operator's response; it does not claim the physical issue is fixed.
 */
export function acknowledgeRecommendation(
  recommendationId: string,
  actor: string,
  actionNote: string,
  batchId = "",
  status: "acknowledged" | "dismissed" = "acknowledged",
  nowTs = Date.now(),
): AcknowledgementCommand {
  const cleanActor = actor.trim() || "Operator";
  const cleanNote = actionNote.trim();

  return {
    recommendationId,
    status,
    actor: cleanActor,
    actionNote: cleanNote,
    events: [
      {
        batchId,
        type: "alert_acknowledged",
        ts: nowTs,
        actor: cleanActor,
        payload: {
          recommendationId,
          status,
          note: cleanNote,
        },
      },
      {
        batchId,
        type: "operator_action_recorded",
        ts: nowTs,
        actor: cleanActor,
        payload: {
          recommendationId,
          note: cleanNote,
        },
      },
    ],
  };
}
