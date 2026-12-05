import { NextResponse } from "next/server";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { getBatchById } from "@/lib/server/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const batch = await getBatchById(id);

    if (!batch) {
      return jsonError(404, `Batch "${id}" not found`);
    }

    // TODO: Compute metrics via Person 1's @/lib/physics once published.
    return NextResponse.json(
      {
        ok: true,
        batch: {
          id: batch.id,
          source: batch.source,
          startedAt: batch.startedAt,
          readings: batch.readings,
          weights: batch.weights,
          anchor: batch.anchor,
          metrics: null,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
