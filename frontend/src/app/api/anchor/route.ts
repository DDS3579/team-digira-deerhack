import { recordAnchor } from "@/lib/server/measurement-service";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";
import { anchorPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = anchorPayloadSchema.parse(body);
    const anchor = await recordAnchor(parsed);
    return jsonOk({ anchor }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
