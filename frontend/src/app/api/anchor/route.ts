import { NextResponse } from "next/server";
import { handleRouteError, parseJsonBody } from "@/lib/server/http";
import { setAnchor } from "@/lib/server/storage";
import { anchorPayloadSchema } from "@/lib/server/validators";

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const parsed = anchorPayloadSchema.parse(body);

    const anchor = await setAnchor({
      batchId: parsed.batchId,
      grams: parsed.grams,
      moisture: parsed.moisture,
      ts: Date.now(),
    });

    return NextResponse.json({ ok: true, anchor }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
