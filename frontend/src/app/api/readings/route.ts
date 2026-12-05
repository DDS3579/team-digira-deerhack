import { verifyDeviceKey } from "@/lib/server/device-auth";
import { handleRouteError, jsonError, jsonOk, readJsonBody } from "@/lib/server/response";
import { ingestLiveReading, recordRejectedReading } from "@/lib/server/reading-service";
import { readingPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export async function POST(request: Request) {
  try {
    const auth = verifyDeviceKey(request.headers);
    if (!auth.ok) {
      return jsonError(401, "Unauthorized device");
    }

    const body = await readJsonBody(request);
    const parsed = readingPayloadSchema.safeParse(body);

    if (!parsed.success) {
      const candidate = (body as { deviceId?: unknown } | null)?.deviceId;
      if (typeof candidate === "string" && DEVICE_ID_PATTERN.test(candidate)) {
        await recordRejectedReading(candidate).catch(() => undefined);
      }
      return handleRouteError(parsed.error);
    }

    const result = await ingestLiveReading(parsed.data);
    if ("duplicate" in result) {
      return jsonError(
        409,
        `Duplicate reading for device "${parsed.data.deviceId}" sequence ${parsed.data.seq}; it was not counted again`
      );
    }

    return jsonOk({ reading: result.reading }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
