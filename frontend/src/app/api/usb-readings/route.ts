import { NextResponse } from "next/server";
import { handleRouteError, parseJsonBody } from "@/lib/server/http";
import { appendLiveReading } from "@/lib/server/storage";
import { readingPayloadSchema } from "@/lib/server/validators";

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const parsed = readingPayloadSchema.parse(body);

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
