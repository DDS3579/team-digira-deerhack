import { handleRouteError, jsonError } from "@/lib/server/http";
import { simPayloadSchema } from "@/lib/server/validators";

export async function POST(request: Request) {
  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      const parsedJson = JSON.parse(text) as unknown;
      simPayloadSchema.parse(parsedJson);
    }

    // Wait for Person 1's @/lib/simulator module before generating simulated batches.
    return jsonError(
      503,
      "Shared simulator module (src/lib/simulator.ts) is not yet available from Person 1."
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonError(400, "Invalid JSON request body");
    }
    return handleRouteError(error);
  }
}
