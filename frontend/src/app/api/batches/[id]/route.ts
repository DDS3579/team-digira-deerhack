import { getBatchDetail, updateBatch } from "@/lib/server/batch-service";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";
import { updateBatchPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const batch = await getBatchDetail(id);
    return jsonOk({ batch });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJsonBody(request);
    const parsed = updateBatchPayloadSchema.parse(body);
    const batch = await updateBatch(id, parsed);
    return jsonOk({ batch });
  } catch (error) {
    return handleRouteError(error);
  }
}
