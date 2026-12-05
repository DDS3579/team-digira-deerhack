import type {
  BatchCommercialRecord,
  BatchEconomicsSummary,
  BusinessCurrency,
  BusinessExpenseCategory,
  BusinessOverviewSummary,
  BusinessSettings,
  CommercialModel,
  CommercialRecordStatus,
  PaymentMethod,
} from "@/types/business";

export interface BusinessRecordWithEconomics {
  record: BatchCommercialRecord;
  economics: BatchEconomicsSummary;
}

export interface OverviewResponse {
  settings: BusinessSettings;
  overview: BusinessOverviewSummary;
  recentRecords: BusinessRecordWithEconomics[];
}

export interface RecordsListResponse {
  settings: BusinessSettings;
  records: BusinessRecordWithEconomics[];
}

export interface RecordDetailResponse {
  settings: BusinessSettings;
  record: BatchCommercialRecord;
  economics: BatchEconomicsSummary;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
  } & T;

  if (!res.ok || payload.ok === false) {
    throw new Error(payload.error || `Request failed (${res.status})`);
  }

  return payload;
}

export function fetchBusinessOverview() {
  return requestJson<OverviewResponse>("/api/business/overview");
}

export function fetchBusinessRecords() {
  return requestJson<RecordsListResponse>("/api/business/records");
}

export function fetchBusinessRecord(batchId: string) {
  return requestJson<RecordDetailResponse>(
    `/api/business/records/${encodeURIComponent(batchId)}`
  );
}

export interface CreateCommercialRecordPayload {
  batchId: string;
  batchLabel?: string;
  model: CommercialModel;
  status?: CommercialRecordStatus;
  currency?: BusinessCurrency;
  conversionRateToBase?: number | null;
  rawInputKg: number;
  driedOutputKg?: number | null;
  supplierName?: string | null;
  customerName?: string | null;
  rawPurchasePricePerKg?: number | null;
  rawPurchaseTotal?: number | null;
  serviceFeeMode?: "PER_BATCH" | "PER_INPUT_KG" | null;
  serviceFeePerBatch?: number | null;
  serviceFeePerKg?: number | null;
  productPriceMode?: "PER_KG" | "FIXED_BATCH" | null;
  productSalePricePerKg?: number | null;
  productFixedBatchPrice?: number | null;
  saleQuantityKg?: number | null;
  notes?: string;
  isDemo?: boolean;
}

export function createBusinessRecord(payload: CreateCommercialRecordPayload) {
  return requestJson<{ record: BatchCommercialRecord; economics: BatchEconomicsSummary }>(
    "/api/business/records",
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export function updateBusinessRecord(
  batchId: string,
  payload: Partial<CreateCommercialRecordPayload>
) {
  return requestJson<{ record: BatchCommercialRecord; economics: BatchEconomicsSummary }>(
    `/api/business/records/${encodeURIComponent(batchId)}`,
    { method: "PATCH", body: JSON.stringify(payload) }
  );
}

export function addBusinessExpense(
  batchId: string,
  payload: {
    category: BusinessExpenseCategory;
    description: string;
    amount: number;
    occurredAt?: number;
    notes?: string;
  }
) {
  return requestJson<{ record: BatchCommercialRecord; economics: BatchEconomicsSummary }>(
    `/api/business/records/${encodeURIComponent(batchId)}/expenses`,
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export function deleteBusinessExpense(batchId: string, expenseId: string) {
  return requestJson<{ record: BatchCommercialRecord; economics: BatchEconomicsSummary }>(
    `/api/business/records/${encodeURIComponent(batchId)}/expenses`,
    { method: "DELETE", body: JSON.stringify({ expenseId }) }
  );
}

export function addBusinessInvoice(
  batchId: string,
  payload: {
    kind: "PRODUCT_SALE" | "DRYING_SERVICE";
    buyerName: string;
    invoiceNumber: string;
    quantityKg?: number | null;
    unitPrice?: number | null;
    fixedAmount?: number | null;
    status?: "DRAFT" | "ISSUED";
    notes?: string;
  }
) {
  return requestJson<{ record: BatchCommercialRecord; economics: BatchEconomicsSummary }>(
    `/api/business/records/${encodeURIComponent(batchId)}/invoices`,
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export function addBusinessPayment(
  batchId: string,
  payload: {
    invoiceId?: string | null;
    direction: "CUSTOMER_RECEIPT" | "SUPPLIER_PAYMENT";
    partyName: string;
    amount: number;
    method?: PaymentMethod;
    reference?: string;
    notes?: string;
  }
) {
  return requestJson<{ record: BatchCommercialRecord; economics: BatchEconomicsSummary }>(
    `/api/business/records/${encodeURIComponent(batchId)}/payments`,
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export function fetchBusinessSettings() {
  return requestJson<{ settings: BusinessSettings }>("/api/business/settings");
}

export function updateBusinessSettings(payload: BusinessSettings) {
  return requestJson<{ settings: BusinessSettings }>("/api/business/settings", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export interface CoreBatchOption {
  id: string;
  source: string;
  origin?: string;
}

/** Read-only helper to list existing Alaichi sensor batches for linking. */
export async function fetchAvailableCoreBatches(): Promise<CoreBatchOption[]> {
  try {
    const res = await fetch("/api/batches", { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; batches?: CoreBatchOption[] };
    return Array.isArray(data.batches) ? data.batches : [];
  } catch {
    return [];
  }
}
