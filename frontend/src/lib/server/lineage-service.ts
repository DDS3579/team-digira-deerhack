import type { LotLineageSummary } from "@/lib/contracts/index";
import { ApiError } from "./errors";
import { readStore } from "./storage";

/**
 * Lot lineage is derived from `parentBatchIds` plus the lot_split / lot_merged
 * events. Missing parent batches are not invented; they simply produce an
 * incomplete traceability chain.
 */
export async function getLotLineage(batchId: string): Promise<LotLineageSummary> {
  const store = await readStore();
  const batch = store.batches.find((item) => item.id === batchId);
  if (!batch) {
    throw new ApiError(404, `Batch "${batchId}" not found`);
  }

  const parentBatchIds = [...(batch.parentBatchIds ?? [])];
  const childBatchIds = store.batches
    .filter((item) => item.id !== batchId && (item.parentBatchIds ?? []).includes(batchId))
    .map((item) => item.id);

  const lineageEvents = store.events
    .filter((event) => event.batchId === batchId && (event.type === "lot_split" || event.type === "lot_merged"))
    .sort((a, b) => a.ts - b.ts);

  return { batchId, parentBatchIds, childBatchIds, lineageEvents };
}
