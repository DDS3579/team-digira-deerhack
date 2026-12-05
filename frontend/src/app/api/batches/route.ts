import { createBatch, listBatchSummaries } from "@/lib/server/batch-service";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";
import { createBatchPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const batches = await listBatchSummaries();
    return jsonOk({ batches });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = createBatchPayloadSchema.parse(body);
    const batch = await createBatch(parsed);
    return jsonOk({ batch }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
