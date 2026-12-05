import { getBusinessSettings, updateBusinessSettings } from "@/lib/business/service";
import { updateSettingsSchema } from "@/lib/business/validators";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getBusinessSettings();
    return jsonOk({ settings });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = updateSettingsSchema.parse(body);
    const settings = await updateBusinessSettings(parsed);
    return jsonOk({ settings });
  } catch (error) {
    return handleRouteError(error);
  }
}
