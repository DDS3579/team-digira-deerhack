import type { InspectionRecord, LabEvidence, MoistureAnchor, WeightRecord } from "@/lib/contracts/index";
import { ApiError } from "./errors";
import { createEvent } from "./event-service";
import { mutateStore, newId } from "./storage";
import type { AnchorPayload, InspectionPayload, LabEvidencePayload, WeightPayload } from "./validators";

function requireBatchExists(store: { batches: { id: string }[] }, batchId: string): void {
  if (!store.batches.some((batch) => batch.id === batchId)) {
    throw new ApiError(404, `Batch "${batchId}" not found`);
  }
}

export async function recordWeight(input: WeightPayload): Promise<WeightRecord> {
  const record: WeightRecord = {
    id: newId("weight"),
    batchId: input.batchId,
    ts: Date.now(),
    grams: input.grams,
    sampleId: input.sampleId,
    demoInput: input.demoInput,
    source: input.source,
  };
  if (input.sampleLabel) record.sampleLabel = input.sampleLabel;

  return mutateStore((store) => {
    requireBatchExists(store, input.batchId);
    store.weights.push(record);
    store.events.push(
      createEvent({
        batchId: input.batchId,
        type: "weight_recorded",
        actor: "operator",
        payload: {
          weightId: record.id,
          grams: record.grams,
          sampleId: record.sampleId,
          demoInput: record.demoInput,
          source: record.source,
        },
      })
    );
    return record;
  });
}

export async function recordAnchor(input: AnchorPayload): Promise<MoistureAnchor> {
  const moistureFraction = input.moistureFraction ?? input.moisture;
  if (moistureFraction === undefined) {
    throw new ApiError(400, "moistureFraction (0..1) is required");
  }

  const anchor: MoistureAnchor = {
    id: newId("anchor"),
    batchId: input.batchId,
    ts: Date.now(),
    grams: input.grams,
    moistureFraction,
    sampleId: input.sampleId,
    source: "manual_entry",
  };
  if (input.meterLabel) anchor.meterLabel = input.meterLabel;
  if (input.methodNote) anchor.methodNote = input.methodNote;

  return mutateStore((store) => {
    requireBatchExists(store, input.batchId);
    store.anchors.push(anchor);
    store.events.push(
      createEvent({
        batchId: input.batchId,
        type: "moisture_anchor_added",
        actor: "operator",
        payload: {
          anchorId: anchor.id,
          grams: anchor.grams,
          moistureFraction: anchor.moistureFraction,
          sampleId: anchor.sampleId,
          meterLabel: anchor.meterLabel,
        },
      })
    );
    return anchor;
  });
}

export async function recordInspection(input: InspectionPayload): Promise<InspectionRecord> {
  const inspection: InspectionRecord = {
    id: newId("inspection"),
    batchId: input.batchId,
    ts: Date.now(),
    actor: input.actor,
    sampleId: input.sampleId,
    observations: input.observations,
    source: "manual_entry",
  };
  if (input.defectsObserved) inspection.defectsObserved = input.defectsObserved;
  if (input.extraneousMatterPct !== undefined) inspection.extraneousMatterPct = input.extraneousMatterPct;

  return mutateStore((store) => {
    requireBatchExists(store, input.batchId);
    store.inspections.push(inspection);
    store.events.push(
      createEvent({
        batchId: input.batchId,
        type: "inspection_recorded",
        actor: input.actor,
        payload: { inspectionId: inspection.id, sampleId: inspection.sampleId },
      })
    );
    return inspection;
  });
}

export async function recordLabEvidence(input: LabEvidencePayload): Promise<LabEvidence> {
  const labEvidence: LabEvidence = {
    id: newId("lab"),
    batchId: input.batchId,
    ts: Date.now(),
    labName: input.labName,
    reportReference: input.reportReference,
    tests: input.tests,
    source: "lab_result",
  };
  if (input.documentName) labEvidence.documentName = input.documentName;

  return mutateStore((store) => {
    requireBatchExists(store, input.batchId);
    store.labEvidence.push(labEvidence);
    store.events.push(
      createEvent({
        batchId: input.batchId,
        type: "lab_evidence_recorded",
        actor: "operator",
        payload: { labEvidenceId: labEvidence.id, reportReference: labEvidence.reportReference },
      })
    );
    return labEvidence;
  });
}
