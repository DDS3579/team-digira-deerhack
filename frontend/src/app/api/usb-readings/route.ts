import { handleRouteError, jsonError, jsonOk, readJsonBody } from "@/lib/server/response";
import { ingestLiveReading } from "@/lib/server/reading-service";
import { readingPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

/**
 * USB Web Serial bridge used by the dashboard. It shares the exact validation and
 * storage path as /api/readings; the only difference is transport (browser serial
 * instead of the device's Wi-Fi POST). It is a local bench convenience and does
 * not perform device-key authentication — see the backend handoff notes.
 */
export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = readingPayloadSchema.parse(body);

    const result = await ingestLiveReading(parsed);
    if ("duplicate" in result) {
      return jsonError(
        409,
        `Duplicate reading for device "${parsed.deviceId}" sequence ${parsed.seq}; it was not counted again`
      );
    }

    return jsonOk({ reading: result.reading }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
