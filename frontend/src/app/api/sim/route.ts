import { getBatchDetail } from "@/lib/server/batch-service";
import { handleRouteError, jsonOk, readOptionalJsonBody } from "@/lib/server/response";
import { generateSimulatedBatch } from "@/lib/server/simulation";
import { simPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readOptionalJsonBody(request);
    const parsed = simPayloadSchema.parse(body);
    const { batchId } = await generateSimulatedBatch({
      batchId: parsed.batchId,
      profileId: parsed.profileId,
    });
    const batch = await getBatchDetail(batchId);
    return jsonOk({ batch }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
