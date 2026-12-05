import { getLotLineage } from "@/lib/server/lineage-service";
import { handleRouteError, jsonOk } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const lineage = await getLotLineage(id);
    return jsonOk({ lineage });
  } catch (error) {
    return handleRouteError(error);
  }
}
