import { recordWeight } from "@/lib/server/measurement-service";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";
import { weightPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = weightPayloadSchema.parse(body);
    const weight = await recordWeight(parsed);
    return jsonOk({ weight }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
