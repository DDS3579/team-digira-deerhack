import { getBusinessOverview } from "@/lib/business/service";
import { handleRouteError, jsonOk } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getBusinessOverview();
    return jsonOk(data);
  } catch (error) {
    return handleRouteError(error);
  }
}
