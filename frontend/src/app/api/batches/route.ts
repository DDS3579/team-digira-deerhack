import { NextResponse } from "next/server";
import { handleRouteError, parseJsonBody } from "@/lib/server/http";
import { createBatch, listBatches } from "@/lib/server/storage";
import { createBatchPayloadSchema } from "@/lib/server/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const batches = await listBatches();
    const summaries = batches.map((batch) => {
      const latestReading =
        batch.readings.length > 0 ? batch.readings[batch.readings.length - 1] : null;
      const latestWeight =
        batch.weights.length > 0 ? batch.weights[batch.weights.length - 1] : null;

      return {
        id: batch.id,
        source: batch.source,
        startedAt: batch.startedAt,
        readingCount: batch.readings.length,
        weightCount: batch.weights.length,
        hasAnchor: batch.anchor !== null,
        latestReading,
        latestWeight,
      };
    });

    return NextResponse.json(
      { ok: true, batches: summaries },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const parsed = createBatchPayloadSchema.parse(body);

    const batch = await createBatch({
      id: parsed.id,
      source: parsed.source,
      startedAt: Date.now(),
    });

    return NextResponse.json({ ok: true, batch }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
