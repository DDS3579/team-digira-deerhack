import { getDeviceHealth } from "@/lib/server/device-health";
import { handleRouteError, jsonOk } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const health = await getDeviceHealth(id);
    return jsonOk({ health });
  } catch (error) {
    return handleRouteError(error);
  }
}
