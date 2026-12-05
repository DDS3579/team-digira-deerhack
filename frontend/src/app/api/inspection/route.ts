import { recordInspection } from "@/lib/server/measurement-service";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";
import { inspectionPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = inspectionPayloadSchema.parse(body);
    const inspection = await recordInspection(parsed);
    return jsonOk({ inspection }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
