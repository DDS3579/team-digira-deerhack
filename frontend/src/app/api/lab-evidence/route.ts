import { recordLabEvidence } from "@/lib/server/measurement-service";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";
import { labEvidencePayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = labEvidencePayloadSchema.parse(body);
    const labEvidence = await recordLabEvidence(parsed);
    return jsonOk({ labEvidence }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
