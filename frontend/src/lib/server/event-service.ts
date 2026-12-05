import type { BatchEvent, BatchEventType, CreateBatchEventInput } from "@/lib/contracts/index";
import { ApiError } from "./errors";
import { mutateStore, newId, readStore, type AlaichiStore } from "./storage";

/**
 * Build an event bound to a batch. Timestamp and id are always server-assigned.
 */
export function createEvent(input: {
  batchId: string;
  type: BatchEventType;
  actor: string;
  payload?: Record<string, unknown>;
  correctionOfEventId?: string;
}): BatchEvent {
  const event: BatchEvent = {
    id: newId("evt"),
    batchId: input.batchId,
    type: input.type,
    ts: Date.now(),
    actor: input.actor,
    payload: input.payload ?? {},
  };
  if (input.correctionOfEventId) {
    event.correctionOfEventId = input.correctionOfEventId;
  }
  return event;
}

/**
 * Append an operator event. History is append-only: corrections carry
 * `correctionOfEventId` and never rewrite an earlier entry.
 */
export async function appendEvent(batchId: string, input: CreateBatchEventInput): Promise<BatchEvent> {
  return mutateStore((store) => {
    const batch = store.batches.find((item) => item.id === batchId);
    if (!batch) {
      throw new ApiError(404, `Batch "${batchId}" not found`);
    }

    if (input.correctionOfEventId) {
      const corrected = store.events.find((event) => event.id === input.correctionOfEventId);
      if (!corrected) {
        throw new ApiError(404, `Corrected event "${input.correctionOfEventId}" not found`);
      }
      if (corrected.batchId !== batchId) {
        throw new ApiError(400, "Corrected event belongs to a different batch");
      }
    }

    const event = createEvent({
      batchId,
      type: input.type,
      actor: input.actor,
      payload: input.payload,
      correctionOfEventId: input.correctionOfEventId,
    });

    store.events.push(event);
    return event;
  });
}

export async function listBatchEvents(batchId: string): Promise<BatchEvent[]> {
  const store: AlaichiStore = await readStore();
  return store.events.filter((event) => event.batchId === batchId).sort((a, b) => a.ts - b.ts);
}
