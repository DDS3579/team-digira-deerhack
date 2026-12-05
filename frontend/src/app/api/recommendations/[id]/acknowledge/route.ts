import { acknowledgeRecommendationById } from "@/lib/server/copilot-service";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";
import { acknowledgeRecommendationPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJsonBody(request);
    const parsed = acknowledgeRecommendationPayloadSchema.parse(body);
    const recommendation = await acknowledgeRecommendationById(id, parsed);
    return jsonOk({ recommendation });
  } catch (error) {
    return handleRouteError(error);
  }
}
