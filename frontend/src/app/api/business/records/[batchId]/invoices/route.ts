import { computeBatchEconomics } from "@/lib/business/calculations";
import { addBatchInvoice } from "@/lib/business/service";
import { createInvoiceSchema } from "@/lib/business/validators";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ batchId: string }> }
) {
  try {
    const { batchId } = await context.params;
    const body = await readJsonBody(request);
    const parsed = createInvoiceSchema.parse(body);
    const record = await addBatchInvoice(decodeURIComponent(batchId), parsed);
    return jsonOk({ record, economics: computeBatchEconomics(record) }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
