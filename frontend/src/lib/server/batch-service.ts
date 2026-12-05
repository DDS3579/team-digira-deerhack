import type {
  Batch,
  BatchAggregate,
  BatchDetail,
  BatchStatus,
  BatchSummary,
  CreateBatchInput,
  SensorReading,
  UpdateBatchInput,
} from "@/lib/contracts/index";
import { ApiError } from "./errors";
import { createEvent } from "./event-service";
import { computeBatchMetrics, usableReadings } from "./metrics";
import { getProfile } from "./profiles";
import { mutateStore, readStore, type AlaichiStore } from "./storage";

function generatedBatchId(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `B-${stamp}-${suffix}`;
}

function requireBatch(store: AlaichiStore, batchId: string): Batch {
  const batch = store.batches.find((item) => item.id === batchId);
  if (!batch) {
    throw new ApiError(404, `Batch "${batchId}" not found`);
  }
  return batch;
}

/**
 * draft → active → completed. Anything else (skipping active, reopening a
 * completed batch) is a conflict, not a silent correction.
 */
export function assertAllowedTransition(from: BatchStatus, to: BatchStatus): void {
  if (from === to) return;
  const allowed = (from === "draft" && to === "active") || (from === "active" && to === "completed");
  if (!allowed) {
    throw new ApiError(409, `Cannot change batch status from "${from}" to "${to}"`);
  }
}

export async function createBatch(input: CreateBatchInput): Promise<Batch> {
  const profile = getProfile(input.processProfileId);
  const now = Date.now();
  const id = input.id?.trim() ? input.id.trim() : generatedBatchId();
  const startImmediately = input.startImmediately === true;

  const batch: Batch = {
    id,
    status: startImmediately ? "active" : "draft",
    source: input.source,
    createdAt: now,
    startedAt: startImmediately ? now : null,
    completedAt: null,
    processProfileId: profile.id,
  };

  if (input.originDistrict !== undefined) batch.originDistrict = input.originDistrict;
  if (input.cooperativeName !== undefined) batch.cooperativeName = input.cooperativeName;
  if (input.producerRef !== undefined) batch.producerRef = input.producerRef;
  if (input.dryerId !== undefined) batch.dryerId = input.dryerId;
  if (input.operatorLabel !== undefined) batch.operatorLabel = input.operatorLabel;
  if (input.notes !== undefined) batch.notes = input.notes;
  if (input.parentBatchIds && input.parentBatchIds.length > 0) batch.parentBatchIds = input.parentBatchIds;

  return mutateStore((store) => {
    if (store.batches.some((item) => item.id === id)) {
      throw new ApiError(409, `Batch "${id}" already exists`);
    }

    for (const parentId of input.parentBatchIds ?? []) {
      if (!store.batches.some((item) => item.id === parentId)) {
        throw new ApiError(404, `Parent batch "${parentId}" not found`);
      }
    }

    store.batches.push(batch);
    store.events.push(
      createEvent({
        batchId: id,
        type: "batch_created",
        actor: input.operatorLabel ?? "system",
        payload: { source: batch.source, processProfileId: batch.processProfileId, status: batch.status },
      })
    );

    if (startImmediately) {
      store.events.push(
        createEvent({
          batchId: id,
          type: "batch_started",
          actor: input.operatorLabel ?? "system",
          payload: { startedAt: now },
        })
      );
    }

    return batch;
  });
}

export async function updateBatch(batchId: string, input: UpdateBatchInput): Promise<Batch> {
  return mutateStore((store) => {
    const batch = requireBatch(store, batchId);
    const now = Date.now();

    if (input.status && input.status !== batch.status) {
      assertAllowedTransition(batch.status, input.status);

      if (input.status === "active") {
        batch.status = "active";
        batch.startedAt = now;
        store.events.push(
          createEvent({
            batchId,
            type: "batch_started",
            actor: "operator",
            payload: { startedAt: now },
          })
        );
      } else if (input.status === "completed") {
        batch.status = "completed";
        batch.completedAt = now;
        store.events.push(
          createEvent({
            batchId,
            type: "batch_completed",
            actor: "operator",
            payload: { completedAt: now },
          })
        );
      }
    }

    if (input.processProfileId !== undefined && input.processProfileId !== batch.processProfileId) {
      const profile = getProfile(input.processProfileId);
      batch.processProfileId = profile.id;
      store.events.push(
        createEvent({
          batchId,
          type: "profile_assigned",
          actor: "operator",
          payload: { processProfileId: profile.id, version: profile.version },
        })
      );
    }

    if (input.originDistrict !== undefined) batch.originDistrict = input.originDistrict;
    if (input.cooperativeName !== undefined) batch.cooperativeName = input.cooperativeName;
    if (input.producerRef !== undefined) batch.producerRef = input.producerRef;
    if (input.dryerId !== undefined) batch.dryerId = input.dryerId;
    if (input.operatorLabel !== undefined) batch.operatorLabel = input.operatorLabel;
    if (input.notes !== undefined) batch.notes = input.notes;

    return batch;
  });
}

export async function getBatchAggregate(batchId: string): Promise<BatchAggregate> {
  const store = await readStore();
  const batch = requireBatch(store, batchId);
  const profile = getProfile(batch.processProfileId);

  return {
    batch,
    profile,
    readings: usableSorted(store.readings.filter((item) => item.batchId === batchId)),
    weights: store.weights.filter((item) => item.batchId === batchId).sort((a, b) => a.ts - b.ts),
    anchors: store.anchors.filter((item) => item.batchId === batchId).sort((a, b) => a.ts - b.ts),
    events: store.events.filter((item) => item.batchId === batchId).sort((a, b) => a.ts - b.ts),
    inspections: store.inspections.filter((item) => item.batchId === batchId).sort((a, b) => a.ts - b.ts),
    labEvidence: store.labEvidence.filter((item) => item.batchId === batchId).sort((a, b) => a.ts - b.ts),
  };
}

/** Readings are returned in arrival order but sorted by server timestamp. */
function usableSorted(readings: SensorReading[]): SensorReading[] {
  return [...readings].sort((a, b) => a.ts - b.ts);
}

export async function getBatchDetail(batchId: string): Promise<BatchDetail> {
  const aggregate = await getBatchAggregate(batchId);
  const metrics = computeBatchMetrics({
    batchId,
    profile: aggregate.profile,
    readings: aggregate.readings,
    weights: aggregate.weights,
    anchors: aggregate.anchors,
  });

  return { ...aggregate, metrics };
}

export async function listBatchSummaries(): Promise<BatchSummary[]> {
  const store = await readStore();

  return [...store.batches]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((batch) => {
      const readings = store.readings.filter((item) => item.batchId === batch.id);
      const weights = store.weights.filter((item) => item.batchId === batch.id);
      const profile = getProfile(batch.processProfileId);
      const metrics = computeBatchMetrics({
        batchId: batch.id,
        profile,
        readings,
        weights,
        anchors: store.anchors.filter((item) => item.batchId === batch.id),
      });
      const ordered = usableReadings(readings);
      const latestReading = ordered.length > 0 ? ordered[ordered.length - 1] : null;

      return {
        id: batch.id,
        status: batch.status,
        source: batch.source,
        createdAt: batch.createdAt,
        startedAt: batch.startedAt,
        completedAt: batch.completedAt,
        processProfileId: batch.processProfileId,
        latestReading,
        readingCount: readings.length,
        latestWeightGrams: metrics.latestWeightGrams,
        weightRemainingPercent: metrics.weightRemainingPercent,
        hasAnchor: store.anchors.some((item) => item.batchId === batch.id),
      };
    });
}

export async function batchExists(batchId: string): Promise<boolean> {
  const store = await readStore();
  return store.batches.some((item) => item.id === batchId);
}

/** Helper shared by the weight/anchor/inspection/lab services. */
export function requireBatchInStore(store: AlaichiStore, batchId: string): void {
  requireBatch(store, batchId);
}

