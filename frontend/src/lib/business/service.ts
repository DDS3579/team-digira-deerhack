import { randomUUID } from "node:crypto";
import { ApiError } from "@/lib/server/errors";
import { readStore } from "@/lib/server/storage";
import {
  computeBatchEconomics,
  computeBusinessOverview,
  computeInvoiceAmount,
  computeInvoicePaidAmount,
} from "./calculations";
import { mutateBusinessStore, readBusinessStore } from "./storage";
import type {
  BatchCommercialRecord,
  BusinessExpense,
  BusinessInvoice,
  BusinessPayment,
  BusinessSettings,
  RecordSource,
} from "@/types/business";
import type { z } from "zod";
import type {
  createExpenseSchema,
  createInvoiceSchema,
  createPaymentSchema,
  createRecordSchema,
  updateRecordSchema,
  updateSettingsSchema,
} from "./validators";

/**
 * Determine record source on the server. Clients cannot spoof LIVE_LINKED
 * unless the batchId actually exists as a live batch in the Alaichi store.
 */
async function resolveRecordSource(batchId: string, isDemo: boolean): Promise<RecordSource> {
  if (isDemo) return "DEMO";
  try {
    const coreStore = await readStore();
    const matched = coreStore.batches.find((b) => b.id === batchId);
    if (!matched) return "MANUAL_LINKED";
    return matched.source === "sim" ? "DEMO" : "LIVE_LINKED";
  } catch {
    return "MANUAL_LINKED";
  }
}

export async function getBusinessOverview() {
  const store = await readBusinessStore();
  const overview = computeBusinessOverview(store.records, store.settings.baseCurrency);
  const recentRecords = [...store.records]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 10)
    .map((record) => ({
      record,
      economics: computeBatchEconomics(record),
    }));

  return {
    settings: store.settings,
    overview,
    recentRecords,
  };
}

export async function listBusinessRecords() {
  const store = await readBusinessStore();
  return {
    settings: store.settings,
    records: [...store.records]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((record) => ({
        record,
        economics: computeBatchEconomics(record),
      })),
  };
}

export async function getBusinessRecordByBatchId(batchId: string) {
  const store = await readBusinessStore();
  const record = store.records.find((r) => r.batchId === batchId);
  if (!record) {
    throw new ApiError(404, `No commercial record found for batch "${batchId}".`);
  }
  return {
    settings: store.settings,
    record,
    economics: computeBatchEconomics(record),
  };
}

export async function createBusinessRecord(
  input: z.infer<typeof createRecordSchema>
): Promise<BatchCommercialRecord> {
  const source = await resolveRecordSource(input.batchId, input.isDemo);
  const now = Date.now();

  return mutateBusinessStore((store) => {
    const existing = store.records.find((r) => r.batchId === input.batchId);
    if (existing) {
      throw new ApiError(409, `A commercial record already exists for batch "${input.batchId}".`);
    }

    const currency = input.currency ?? store.settings.baseCurrency;
    const rate =
      currency === store.settings.baseCurrency
        ? 1
        : input.conversionRateToBase ?? store.settings.manualRatesToBase[currency] ?? null;

    if (currency !== store.settings.baseCurrency && (!rate || rate <= 0)) {
      throw new ApiError(
        400,
        `Manual conversion rate to ${store.settings.baseCurrency} is required when using ${currency}.`
      );
    }

    const record: BatchCommercialRecord = {
      id: randomUUID(),
      batchId: input.batchId,
      batchLabel: input.batchLabel || input.batchId,
      model: input.model,
      status: input.status,
      currency,
      conversionRateToBase: rate,
      createdAt: now,
      updatedAt: now,
      rawInputKg: input.rawInputKg,
      driedOutputKg: input.driedOutputKg ?? null,
      supplierName: input.model === "OWN_AND_SELL" ? input.supplierName ?? null : null,
      customerName: input.customerName ?? null,
      rawPurchasePricePerKg:
        input.model === "OWN_AND_SELL" ? input.rawPurchasePricePerKg ?? null : null,
      rawPurchaseTotal:
        input.model === "OWN_AND_SELL" ? input.rawPurchaseTotal ?? null : null,
      serviceFeeMode:
        input.model === "DRYING_SERVICE" ? input.serviceFeeMode ?? null : null,
      serviceFeePerBatch:
        input.model === "DRYING_SERVICE" ? input.serviceFeePerBatch ?? null : null,
      serviceFeePerKg:
        input.model === "DRYING_SERVICE" ? input.serviceFeePerKg ?? null : null,
      productPriceMode:
        input.model === "OWN_AND_SELL" ? input.productPriceMode ?? null : null,
      productSalePricePerKg:
        input.model === "OWN_AND_SELL" ? input.productSalePricePerKg ?? null : null,
      productFixedBatchPrice:
        input.model === "OWN_AND_SELL" ? input.productFixedBatchPrice ?? null : null,
      saleQuantityKg:
        input.model === "OWN_AND_SELL" ? input.saleQuantityKg ?? null : null,
      expenses: [],
      invoices: [],
      payments: [],
      notes: input.notes ?? "",
      source,
    };

    store.records.push(record);
    return record;
  });
}

export async function updateBusinessRecord(
  batchId: string,
  input: z.infer<typeof updateRecordSchema>
): Promise<BatchCommercialRecord> {
  return mutateBusinessStore((store) => {
    const idx = store.records.findIndex((r) => r.batchId === batchId);
    if (idx === -1) {
      throw new ApiError(404, `No commercial record found for batch "${batchId}".`);
    }

    const prev = store.records[idx];
    const nextModel = input.model ?? prev.model;
    const nextCurrency = input.currency ?? prev.currency;
    const nextRate =
      nextCurrency === store.settings.baseCurrency
        ? 1
        : input.conversionRateToBase !== undefined
          ? input.conversionRateToBase
          : prev.conversionRateToBase ?? store.settings.manualRatesToBase[nextCurrency] ?? null;

    if (nextCurrency !== store.settings.baseCurrency && (!nextRate || nextRate <= 0)) {
      throw new ApiError(
        400,
        `Manual conversion rate to ${store.settings.baseCurrency} is required when using ${nextCurrency}.`
      );
    }

    const updated: BatchCommercialRecord = {
      ...prev,
      ...input,
      model: nextModel,
      currency: nextCurrency,
      conversionRateToBase: nextRate,
      updatedAt: Date.now(),
    };

    store.records[idx] = updated;
    return updated;
  });
}

export async function addBatchExpense(
  batchId: string,
  input: z.infer<typeof createExpenseSchema>
): Promise<BatchCommercialRecord> {
  return mutateBusinessStore((store) => {
    const record = store.records.find((r) => r.batchId === batchId);
    if (!record) {
      throw new ApiError(404, `No commercial record found for batch "${batchId}".`);
    }

    const expense: BusinessExpense = {
      id: randomUUID(),
      batchId,
      category: input.category,
      description: input.description,
      amount: input.amount,
      currency: record.currency,
      occurredAt: input.occurredAt ?? Date.now(),
      notes: input.notes,
    };

    record.expenses.push(expense);
    record.updatedAt = Date.now();
    return record;
  });
}

export async function deleteBatchExpense(
  batchId: string,
  expenseId: string
): Promise<BatchCommercialRecord> {
  return mutateBusinessStore((store) => {
    const record = store.records.find((r) => r.batchId === batchId);
    if (!record) {
      throw new ApiError(404, `No commercial record found for batch "${batchId}".`);
    }

    const before = record.expenses.length;
    record.expenses = record.expenses.filter((e) => e.id !== expenseId);
    if (record.expenses.length === before) {
      throw new ApiError(404, `Expense "${expenseId}" not found on batch "${batchId}".`);
    }
    record.updatedAt = Date.now();
    return record;
  });
}

export async function addBatchInvoice(
  batchId: string,
  input: z.infer<typeof createInvoiceSchema>
): Promise<BatchCommercialRecord> {
  return mutateBusinessStore((store) => {
    const record = store.records.find((r) => r.batchId === batchId);
    if (!record) {
      throw new ApiError(404, `No commercial record found for batch "${batchId}".`);
    }

    const expectedKind =
      record.model === "OWN_AND_SELL" ? "PRODUCT_SALE" : "DRYING_SERVICE";
    if (input.kind !== expectedKind) {
      throw new ApiError(
        400,
        `Invoice kind ${input.kind} does not match batch model ${record.model}.`
      );
    }

    const invoice: BusinessInvoice = {
      id: randomUUID(),
      batchId,
      kind: input.kind,
      buyerName: input.buyerName,
      invoiceNumber: input.invoiceNumber,
      quantityKg: input.quantityKg ?? null,
      unitPrice: input.unitPrice ?? null,
      fixedAmount: input.fixedAmount ?? null,
      currency: record.currency,
      issuedAt: input.issuedAt ?? Date.now(),
      status: input.status,
      notes: input.notes,
    };

    record.invoices.push(invoice);
    record.updatedAt = Date.now();
    return record;
  });
}

export async function addBatchPayment(
  batchId: string,
  input: z.infer<typeof createPaymentSchema>
): Promise<BatchCommercialRecord> {
  return mutateBusinessStore((store) => {
    const record = store.records.find((r) => r.batchId === batchId);
    if (!record) {
      throw new ApiError(404, `No commercial record found for batch "${batchId}".`);
    }

    if (input.invoiceId) {
      const inv = record.invoices.find((i) => i.id === input.invoiceId);
      if (!inv) {
        throw new ApiError(404, `Invoice "${input.invoiceId}" not found on batch "${batchId}".`);
      }
    }

    const payment: BusinessPayment = {
      id: randomUUID(),
      batchId,
      invoiceId: input.invoiceId ?? null,
      direction: input.direction,
      partyName: input.partyName,
      amount: input.amount,
      currency: record.currency,
      paidAt: input.paidAt ?? Date.now(),
      method: input.method,
      reference: input.reference,
      notes: input.notes,
    };

    record.payments.push(payment);

    // Update linked invoice status honestly based only on payments linked to that invoice.
    if (payment.invoiceId && payment.direction === "CUSTOMER_RECEIPT") {
      const inv = record.invoices.find((i) => i.id === payment.invoiceId);
      if (inv && inv.status !== "CANCELLED") {
        const total = computeInvoiceAmount(inv);
        const paid = computeInvoicePaidAmount(inv.id, record.payments);
        if (total > 0 && paid >= total) {
          inv.status = "PAID";
        } else if (paid > 0) {
          inv.status = "PARTIALLY_PAID";
        }
      }
    }

    record.updatedAt = Date.now();
    return record;
  });
}

export async function getBusinessSettings(): Promise<BusinessSettings> {
  const store = await readBusinessStore();
  return store.settings;
}

export async function updateBusinessSettings(
  input: z.infer<typeof updateSettingsSchema>
): Promise<BusinessSettings> {
  return mutateBusinessStore((store) => {
    store.settings = {
      businessName: input.businessName,
      baseCurrency: input.baseCurrency,
      defaultTargetMarginPercent: input.defaultTargetMarginPercent,
      manualRatesToBase: {
        ...store.settings.manualRatesToBase,
        ...(input.manualRatesToBase ?? {}),
        [input.baseCurrency]: 1,
      },
    };
    return store.settings;
  });
}
