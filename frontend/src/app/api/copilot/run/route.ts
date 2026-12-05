import { runCopilotForBatch } from "@/lib/server/copilot-service";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";
import { copilotRunPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = copilotRunPayloadSchema.parse(body);
    const result = await runCopilotForBatch(parsed.batchId);
    return jsonOk({ result });
  } catch (error) {
    return handleRouteError(error);
  }
}
