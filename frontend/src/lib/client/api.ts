import { z } from "zod";
import type {
  AnchorEntry,
  AnchorEntryInput,
  ApiErrorResponse,
  Batch,
  BatchDetail,
  BatchSummary,
  CreateBatchInput,
  HealthResponse,
  WeightEntry,
  WeightEntryInput,
} from "../contracts";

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
  return requestJson<BatchSummary[]>("/api/batches");
}

export async function fetchBatchDetail(batchId: string): Promise<BatchDetail> {
  return requestJson<BatchDetail>(`/api/batches/${encodeURIComponent(batchId)}`);
}

export async function createBatch(input: CreateBatchInput): Promise<Batch> {
  return requestJson<Batch>("/api/batches", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function submitWeight(input: WeightEntryInput): Promise<WeightEntry> {
  return requestJson<WeightEntry>("/api/weights", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function submitAnchor(input: AnchorEntryInput): Promise<AnchorEntry> {
  return requestJson<AnchorEntry>("/api/anchor", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function triggerSimulation(batchId?: string): Promise<BatchDetail> {
  return requestJson<BatchDetail>("/api/sim", {
    method: "POST",
    body: JSON.stringify(batchId ? { batchId } : {}),
  });
}
