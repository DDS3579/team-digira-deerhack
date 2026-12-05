import { buildBatchPassport } from "@/lib/passport";
import { getBatchAggregate } from "@/lib/server/batch-service";
import { listBatchRecommendations } from "@/lib/server/copilot-service";
import { computeBatchMetrics } from "@/lib/server/metrics";
import { handleRouteError, jsonOk } from "@/lib/server/response";
import { getProfile } from "@/lib/server/profiles";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;

    const aggregate = await getBatchAggregate(id);
    const profile = getProfile(aggregate.batch.processProfileId);
    const metrics = computeBatchMetrics({
      batchId: id,
      profile,
      readings: aggregate.readings,
      weights: aggregate.weights,
      anchors: aggregate.anchors,
    });
    const recommendations = await listBatchRecommendations(id);

    // The passport module (Agent 05) assembles the evidence bundle and disclaimers.
    const passport = buildBatchPassport(aggregate, profile, metrics, recommendations, Date.now(), "/card");

    return jsonOk({ passport });
  } catch (error) {
    return handleRouteError(error);
  }
}
