import { appendEvent } from "@/lib/server/event-service";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";
import { batchEventPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJsonBody(request);
    const parsed = batchEventPayloadSchema.parse(body);
    const event = await appendEvent(id, {
      type: parsed.type,
      actor: parsed.actor,
      payload: parsed.payload,
      correctionOfEventId: parsed.correctionOfEventId,
    });
    return jsonOk({ event }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
