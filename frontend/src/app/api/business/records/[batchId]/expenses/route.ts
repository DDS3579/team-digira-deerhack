import { computeBatchEconomics } from "@/lib/business/calculations";
import { addBatchExpense, deleteBatchExpense } from "@/lib/business/service";
import { createExpenseSchema, deleteExpenseSchema } from "@/lib/business/validators";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ batchId: string }> }
) {
  try {
    const { batchId } = await context.params;
    const body = await readJsonBody(request);
    const parsed = createExpenseSchema.parse(body);
    const record = await addBatchExpense(decodeURIComponent(batchId), parsed);
    return jsonOk({ record, economics: computeBatchEconomics(record) }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ batchId: string }> }
) {
  try {
    const { batchId } = await context.params;
    const body = await readJsonBody(request);
    const parsed = deleteExpenseSchema.parse(body);
    const record = await deleteBatchExpense(decodeURIComponent(batchId), parsed.expenseId);
    return jsonOk({ record, economics: computeBatchEconomics(record) });
  } catch (error) {
    return handleRouteError(error);
  }
}
