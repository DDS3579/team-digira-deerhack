import { NextResponse } from "next/server";
import { verifyDeviceKey } from "@/lib/server/device-auth";
import { handleRouteError, jsonError, parseJsonBody } from "@/lib/server/http";
import { appendLiveReading } from "@/lib/server/storage";
import { readingPayloadSchema } from "@/lib/server/validators";

export async function POST(request: Request) {
  try {
    const auth = verifyDeviceKey(request.headers);
    if (!auth.ok) {
      return jsonError(401, "Unauthorized");
    }

    const body = await parseJsonBody(request);
    const parsed = readingPayloadSchema.parse(body);

    // Server assigns authoritative timestamp and source; device values are never trusted.
    const reading = await appendLiveReading({
      batchId: parsed.batchId,
      deviceId: parsed.deviceId,
      seq: parsed.seq,
      T: parsed.T,
      RH: parsed.RH,
      dhtT: parsed.dhtT,
      ts: Date.now(),
      source: "live",
    });

    return NextResponse.json({ ok: true, reading }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
