import { computeBatchEconomics } from "@/lib/business/calculations";
import { addBatchPayment } from "@/lib/business/service";
import { createPaymentSchema } from "@/lib/business/validators";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ batchId: string }> }
) {
  try {
    const { batchId } = await context.params;
    const body = await readJsonBody(request);
    const parsed = createPaymentSchema.parse(body);
    const record = await addBatchPayment(decodeURIComponent(batchId), parsed);
    return jsonOk({ record, economics: computeBatchEconomics(record) }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
