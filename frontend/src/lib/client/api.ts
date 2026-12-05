import { z } from "zod";
import type {
  AnchorEntry,
  AnchorEntryInput,
  ApiErrorResponse,
  Batch,
  BatchDetail,
  BatchMetrics,
  BatchSummary,
  CreateBatchInput,
  HealthResponse,
  SensorReading,
  WeightEntry,
  WeightEntryInput,
} from "../contracts";
import { computeBatchMetrics } from "../physics";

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

export const weightFormSchema = z.object({
  grams: z.number().finite().positive("Weight must be greater than 0 grams."),
  demoInput: z.boolean(),
});

export const anchorFormSchema = z.object({
  grams: z.number().finite().positive("Sample weight must be greater than 0 grams."),
  moisture: z
    .number()
    .finite()
    .min(0, "Moisture fraction must be at least 0.")
    .lt(1, "Moisture fraction must be less than 1 (e.g. 0.80 for 80%)."),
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
      // Ignore non-JSON error body and keep the HTTP status message.
    }
    throw new ApiClientError(errorMessage, response.status, details);
  }

  return (await response.json()) as T;
}

export async function checkHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/health");
}

export async function fetchBatches(): Promise<BatchSummary[]> {
  const data = await requestJson<BatchSummary[] | { batches?: BatchSummary[] }>("/api/batches");
  if (Array.isArray(data)) {
    return data;
  }
  return Array.isArray(data?.batches) ? data.batches : [];
}

interface RawBackendBatchDetail {
  id: string;
  source: Batch["source"];
  startedAt: number;
  readings?: SensorReading[];
  weights?: WeightEntry[];
  anchor?: AnchorEntry | null;
  metrics?: BatchMetrics | null;
}

export async function fetchBatchDetail(batchId: string): Promise<BatchDetail> {
  const data = await requestJson<
    BatchDetail | { ok?: boolean; batch?: RawBackendBatchDetail }
  >(`/api/batches/${encodeURIComponent(batchId)}`);

  if ("readings" in data && "batch" in data && data.batch && !("readings" in data.batch)) {
    return data as BatchDetail;
  }

  const raw = ("batch" in data && data.batch ? data.batch : data) as RawBackendBatchDetail;
  const readings = Array.isArray(raw.readings) ? raw.readings : [];
  const weights = Array.isArray(raw.weights) ? raw.weights : [];
  const anchor = raw.anchor ?? null;
  const metrics = raw.metrics ?? computeBatchMetrics(readings, weights, anchor);

  return {
    batch: {
      id: raw.id,
      source: raw.source,
      startedAt: raw.startedAt,
    },
    readings,
    weights,
    anchor,
    metrics,
  };
}

export async function createBatch(input: CreateBatchInput): Promise<Batch> {
  const data = await requestJson<Batch | { batch?: Batch }>("/api/batches", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return "batch" in data && data.batch ? data.batch : (data as Batch);
}

export async function submitWeight(input: WeightEntryInput): Promise<WeightEntry> {
  const data = await requestJson<WeightEntry | { weight?: WeightEntry }>("/api/weights", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return "weight" in data && data.weight ? data.weight : (data as WeightEntry);
}

export async function submitAnchor(input: AnchorEntryInput): Promise<AnchorEntry> {
  const data = await requestJson<AnchorEntry | { anchor?: AnchorEntry }>("/api/anchor", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return "anchor" in data && data.anchor ? data.anchor : (data as AnchorEntry);
}

export async function triggerSimulation(batchId?: string): Promise<BatchDetail> {
  return requestJson<BatchDetail>("/api/sim", {
    method: "POST",
    body: JSON.stringify(batchId ? { batchId } : {}),
  });
}
