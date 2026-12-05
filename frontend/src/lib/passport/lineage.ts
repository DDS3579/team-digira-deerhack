import type { BatchAggregate, LotLineageSummary } from "@/lib/contracts/index";

/**
 * Build parent/child lot lineage from batch metadata and append-only split/merge events.
 * Never erases parent IDs or invents lineage when none is recorded.
 */
export function buildLotLineageSummary(
  aggregate: BatchAggregate,
): LotLineageSummary {
  const parentSet = new Set<string>(aggregate.batch.parentBatchIds ?? []);
  const childSet = new Set<string>();
  const lineageEvents = aggregate.events.filter(
    (e) => e.type === "lot_split" || e.type === "lot_merged",
  );

  for (let i = 0; i < lineageEvents.length; i++) {
    const evt = lineageEvents[i];
    if (evt.type === "lot_merged" && Array.isArray(evt.payload.parentBatchIds)) {
      for (const pid of evt.payload.parentBatchIds) {
        if (typeof pid === "string" && pid.trim()) {
          parentSet.add(pid.trim());
        }
      }
    }
    if (evt.type === "lot_split" && Array.isArray(evt.payload.childBatchIds)) {
      for (const cid of evt.payload.childBatchIds) {
        if (typeof cid === "string" && cid.trim()) {
          childSet.add(cid.trim());
        }
      }
    }
  }

  return {
    batchId: aggregate.batch.id,
    parentBatchIds: Array.from(parentSet),
    childBatchIds: Array.from(childSet),
    lineageEvents,
  };
}
