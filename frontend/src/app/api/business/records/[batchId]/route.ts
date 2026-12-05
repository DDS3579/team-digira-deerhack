import { computeBatchEconomics } from "@/lib/business/calculations";
import { getBusinessRecordByBatchId, updateBusinessRecord } from "@/lib/business/service";
import { updateRecordSchema } from "@/lib/business/validators";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ batchId: string }> }
) {
  try {
    const { batchId } = await context.params;
    const data = await getBusinessRecordByBatchId(decodeURIComponent(batchId));
    return jsonOk(data);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ batchId: string }> }
) {
  try {
    const { batchId } = await context.params;
    const body = await readJsonBody(request);
    const parsed = updateRecordSchema.parse(body);
    const record = await updateBusinessRecord(decodeURIComponent(batchId), parsed);
    return jsonOk({ record, economics: computeBatchEconomics(record) });
  } catch (error) {
    return handleRouteError(error);
  }
}
