import { NextResponse } from "next/server";
import { handleRouteError, parseJsonBody } from "@/lib/server/http";
import { appendWeight } from "@/lib/server/storage";
import { weightPayloadSchema } from "@/lib/server/validators";

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const parsed = weightPayloadSchema.parse(body);

    const weight = await appendWeight({
      batchId: parsed.batchId,
      grams: parsed.grams,
      demoInput: parsed.demoInput,
      ts: Date.now(),
    });

    return NextResponse.json({ ok: true, weight }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
