import { z } from "zod";
import type {
  AcknowledgeRecommendationInput,
  ApiErrorResponse,
  Batch,
  BatchDetail,
  BatchEvent,
  BatchPassport,
  BatchSummary,
  CopilotRunResult,
  CreateBatchEventInput,
  CreateBatchInput,
  DeviceHealth,
  HealthResponse,
  InspectionRecord,
  InspectionRecordInput,
  LabEvidence,
  LabEvidenceInput,
  MoistureAnchor,
  MoistureAnchorInput,
  Recommendation,
  UpdateBatchInput,
  WeightRecord,
  WeightRecordInput,
} from "@/lib/contracts/index";
import {
  createMockAcknowledgedRecommendation,
  createMockBatchEvent,
  createMockCopilotRun,
  createMockDeviceHealth,
  createMockInspection,
  createMockLabEvidence,
} from "./mock-adapter";

export class ApiClientError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
  }
}

export interface ApiResult<T> {
  data: T;
  mocked: boolean;
}

export const weightFormSchema = z.object({
  grams: z.number().finite().positive("Weight must be greater than 0 grams."),
  sampleId: z.string().trim().min(1, "Sample ID is required."),
  sampleLabel: z.string().trim().optional(),
  demoInput: z.boolean(),
});

export const anchorFormSchema = z.object({
  grams: z.number().finite().positive("Sample weight must be greater than 0 grams."),
  sampleId: z.string().trim().min(1, "Sample ID is required."),
  moistureFraction: z
    .number()
    .finite()
    .min(0, "Moisture must be at least 0%.")
    .lt(1, "Moisture must be less than 100%."),
  meterLabel: z.string().trim().optional(),
  methodNote: z.string().trim().optional(),
});

export const operatorNoteSchema = z.object({
  actor: z.string().trim().min(1, "Operator name/label is required."),
  note: z.string().trim().min(1, "Note cannot be empty."),
});

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    let details: unknown;
    try {
      const body = (await response.json()) as Partial<ApiErrorResponse>;
      if (body.error) {
        errorMessage = body.error;
      }
      details = body.details;
    } catch {
      // Ignore non-JSON error body and keep HTTP status message.
    }
    throw new ApiClientError(errorMessage, response.status, details);
  }

  return (await response.json()) as T;
}

function isMissingEndpointError(err: unknown): boolean {
  return err instanceof ApiClientError && (err.status === 404 || err.status === 405 || err.status === 501);
}

export async function checkHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/health");
}

export async function fetchBatches(): Promise<BatchSummary[]> {
  const raw = await requestJson<BatchSummary[] | { batches: BatchSummary[] }>("/api/batches");
  return Array.isArray(raw) ? raw : raw.batches;
}

export async function fetchBatchDetail(batchId: string): Promise<BatchDetail> {
  const raw = await requestJson<BatchDetail | { batch: BatchDetail }>(
    `/api/batches/${encodeURIComponent(batchId)}`,
  );
  if ("batch" in raw && "readings" in raw.batch) {
    return raw.batch;
  }
  return raw as BatchDetail;
}

export async function createBatch(input: CreateBatchInput): Promise<Batch> {
  const raw = await requestJson<Batch | { batch: Batch }>("/api/batches", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return "batch" in raw ? raw.batch : raw;
}

export async function updateBatch(
  batchId: string,
  input: UpdateBatchInput,
): Promise<ApiResult<Batch>> {
  try {
    const raw = await requestJson<Batch | { batch: Batch }>(
      `/api/batches/${encodeURIComponent(batchId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      },
    );
    return { data: "batch" in raw ? raw.batch : raw, mocked: false };
  } catch (err) {
    if (isMissingEndpointError(err)) {
      return {
        data: {
          id: batchId,
          status: input.status ?? "active",
          source: "live",
          createdAt: Date.now(),
          startedAt: Date.now(),
          completedAt: input.status === "completed" ? Date.now() : null,
          processProfileId: input.processProfileId ?? "demo-cardamom-v1",
        },
        mocked: true,
      };
    }
    throw err;
  }
}

export async function submitWeight(input: WeightRecordInput): Promise<WeightRecord> {
  const raw = await requestJson<WeightRecord | { weight: WeightRecord }>("/api/weights", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return "weight" in raw ? raw.weight : raw;
}

export async function submitAnchor(input: MoistureAnchorInput): Promise<MoistureAnchor> {
  const raw = await requestJson<MoistureAnchor | { anchor: MoistureAnchor }>("/api/anchor", {
    method: "POST",
    body: JSON.stringify({
      ...input,
      // Include legacy `moisture` field alongside `moistureFraction` for backward compatibility.
      moisture: input.moistureFraction,
    }),
  });
  return "anchor" in raw ? raw.anchor : raw;
}

export async function triggerSimulation(batchId?: string): Promise<BatchDetail> {
  const raw = await requestJson<BatchDetail | { batch: BatchDetail }>("/api/sim", {
    method: "POST",
    body: JSON.stringify(batchId ? { batchId } : {}),
  });
  if ("batch" in raw && "readings" in raw.batch) {
    return raw.batch;
  }
  return raw as BatchDetail;
}

export async function fetchDeviceHealth(deviceId: string): Promise<ApiResult<DeviceHealth>> {
  try {
    const raw = await requestJson<DeviceHealth | { health: DeviceHealth }>(
      `/api/devices/${encodeURIComponent(deviceId)}/health`,
    );
    return { data: "health" in raw ? raw.health : raw, mocked: false };
  } catch (err) {
    if (isMissingEndpointError(err)) {
      return { data: createMockDeviceHealth(deviceId), mocked: true };
    }
    throw err;
  }
}

export async function appendBatchEvent(
  batchId: string,
  input: CreateBatchEventInput,
): Promise<ApiResult<BatchEvent>> {
  try {
    const raw = await requestJson<BatchEvent | { event: BatchEvent }>(
      `/api/batches/${encodeURIComponent(batchId)}/events`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
    return { data: "event" in raw ? raw.event : raw, mocked: false };
  } catch (err) {
    if (isMissingEndpointError(err)) {
      return { data: createMockBatchEvent(batchId, input), mocked: true };
    }
    throw err;
  }
}

export async function runCopilot(
  batchId: string,
  fallbackContext: {
    latestTempC: number | null;
    readingAgeSeconds: number | null;
    hasAnchor: boolean;
    gapMinutes: number;
  },
): Promise<ApiResult<CopilotRunResult>> {
  try {
    const raw = await requestJson<CopilotRunResult | { result: CopilotRunResult }>(
      "/api/copilot/run",
      {
        method: "POST",
        body: JSON.stringify({ batchId }),
      },
    );
    return { data: "result" in raw ? raw.result : raw, mocked: false };
  } catch (err) {
    if (isMissingEndpointError(err)) {
      return {
        data: createMockCopilotRun(batchId, fallbackContext),
        mocked: true,
      };
    }
    throw err;
  }
}

export async function acknowledgeRecommendation(
  recommendationId: string,
  batchId: string,
  input: AcknowledgeRecommendationInput,
): Promise<ApiResult<Recommendation>> {
  try {
    const raw = await requestJson<Recommendation | { recommendation: Recommendation }>(
      `/api/recommendations/${encodeURIComponent(recommendationId)}/acknowledge`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
    return { data: "recommendation" in raw ? raw.recommendation : raw, mocked: false };
  } catch (err) {
    if (isMissingEndpointError(err)) {
      return {
        data: createMockAcknowledgedRecommendation(recommendationId, batchId, input),
        mocked: true,
      };
    }
    throw err;
  }
}

export async function fetchBatchPassport(batchId: string): Promise<BatchPassport> {
  const raw = await requestJson<BatchPassport | { passport: BatchPassport }>(
    `/api/batches/${encodeURIComponent(batchId)}/passport`,
  );
  return "passport" in raw ? raw.passport : raw;
}

export async function submitInspection(
  input: InspectionRecordInput,
): Promise<ApiResult<InspectionRecord>> {
  try {
    const raw = await requestJson<InspectionRecord | { inspection: InspectionRecord }>(
      "/api/inspection",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
    return { data: "inspection" in raw ? raw.inspection : raw, mocked: false };
  } catch (err) {
    if (isMissingEndpointError(err)) {
      return { data: createMockInspection(input), mocked: true };
    }
    throw err;
  }
}

export async function submitLabEvidence(
  input: LabEvidenceInput,
): Promise<ApiResult<LabEvidence>> {
  try {
    const raw = await requestJson<LabEvidence | { labEvidence: LabEvidence }>(
      "/api/lab-evidence",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
    return { data: "labEvidence" in raw ? raw.labEvidence : raw, mocked: false };
  } catch (err) {
    if (isMissingEndpointError(err)) {
      return { data: createMockLabEvidence(input), mocked: true };
    }
    throw err;
  }
}
