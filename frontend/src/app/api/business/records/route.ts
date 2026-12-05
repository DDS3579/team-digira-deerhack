import { computeBatchEconomics } from "@/lib/business/calculations";
import { createBusinessRecord, listBusinessRecords } from "@/lib/business/service";
import { createRecordSchema } from "@/lib/business/validators";
import { handleRouteError, jsonOk, readJsonBody } from "@/lib/server/response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await listBusinessRecords();
    return jsonOk(data);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const parsed = createRecordSchema.parse(body);
    const record = await createBusinessRecord(parsed);
    return jsonOk({ record, economics: computeBatchEconomics(record) }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
