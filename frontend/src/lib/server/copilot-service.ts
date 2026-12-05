import type { CopilotContext, CopilotRunResult, Recommendation } from "@/lib/contracts/index";
import { runProcessCopilot } from "@/lib/copilot";
import { ApiError } from "./errors";
import { createEvent } from "./event-service";
import { computeDeviceHealth } from "./device-health";
import { computeBatchMetrics } from "./metrics";
import { getProfile } from "./profiles";
import { mutateStore, readStore } from "./storage";

/**
 * Deterministic observe → assess → recommend step.
 *
 * Context is built from the store inside a single mutation so the recommendation
 * evidence matches exactly what is persisted. No network or LLM call is made.
 */
export async function runCopilotForBatch(batchId: string): Promise<CopilotRunResult> {
  return mutateStore((store) => {
    const batch = store.batches.find((item) => item.id === batchId);
    if (!batch) {
      throw new ApiError(404, `Batch "${batchId}" not found`);
    }

    const profile = getProfile(batch.processProfileId);
    const readings = store.readings
      .filter((reading) => reading.batchId === batchId)
      .sort((a, b) => a.ts - b.ts);
    const weights = store.weights.filter((weight) => weight.batchId === batchId).sort((a, b) => a.ts - b.ts);
    const anchors = store.anchors.filter((anchor) => anchor.batchId === batchId).sort((a, b) => a.ts - b.ts);
    const events = store.events.filter((event) => event.batchId === batchId).sort((a, b) => a.ts - b.ts);
    const existingRecommendations = store.recommendations.filter(
      (recommendation) => recommendation.batchId === batchId
    );

    const metrics = computeBatchMetrics({
      batchId,
      profile,
      readings,
      weights,
      anchors,
    });

    const latestDeviceId = readings.length > 0 ? readings[readings.length - 1].deviceId : null;
    const deviceHealth = latestDeviceId ? computeDeviceHealth(store, latestDeviceId) : null;

    const nowTs = Date.now();
    const context: CopilotContext = {
      batch,
      profile,
      readings,
      metrics,
      deviceHealth,
      weights,
      anchors,
      events,
      existingRecommendations,
      nowTs,
    };

    // The copilot module (Agent 04) owns the deterministic rules and de-duplication.
    const copilotResult = runProcessCopilot(context);
    const newRecommendations = copilotResult.newRecommendations;

    for (const recommendation of newRecommendations) {
      store.recommendations.push(recommendation);
      store.events.push(
        createEvent({
          batchId,
          type: "alert_created",
          actor: "copilot",
          payload: {
            recommendationId: recommendation.id,
            ruleId: recommendation.ruleId,
            severity: recommendation.severity,
            title: recommendation.title,
          },
        })
      );
    }

    const activeRecommendations = copilotResult.activeRecommendations;

    return {
      batchId,
      evaluatedAt: nowTs,
      newRecommendations,
      activeRecommendations,
    };
  });
}

/**
 * Record a human acknowledgement or dismissal. The recommendation is updated and
 * the action is appended to the batch history; nothing is rewritten silently.
 */
export async function acknowledgeRecommendationById(
  recommendationId: string,
  input: { actor: string; actionNote: string; status?: "acknowledged" | "dismissed" }
): Promise<Recommendation> {
  return mutateStore((store) => {
    const recommendation = store.recommendations.find((item) => item.id === recommendationId);
    if (!recommendation) {
      throw new ApiError(404, `Recommendation "${recommendationId}" not found`);
    }
    if (recommendation.status !== "open") {
      throw new ApiError(409, `Recommendation is already ${recommendation.status}`);
    }

    recommendation.status = input.status ?? "acknowledged";

    store.events.push(
      createEvent({
        batchId: recommendation.batchId,
        type: "alert_acknowledged",
        actor: input.actor,
        payload: {
          recommendationId: recommendation.id,
          ruleId: recommendation.ruleId,
          status: recommendation.status,
        },
      })
    );

    store.events.push(
      createEvent({
        batchId: recommendation.batchId,
        type: "operator_action_recorded",
        actor: input.actor,
        payload: {
          recommendationId: recommendation.id,
          actionNote: input.actionNote,
        },
      })
    );

    return recommendation;
  });
}

export async function listBatchRecommendations(batchId: string): Promise<Recommendation[]> {
  const store = await readStore();
  return store.recommendations
    .filter((recommendation) => recommendation.batchId === batchId)
    .sort((a, b) => b.createdAt - a.createdAt);
}
