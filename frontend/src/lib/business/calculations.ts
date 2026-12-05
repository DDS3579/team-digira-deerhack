import type {
  BatchCommercialRecord,
  BatchEconomicsSummary,
  BusinessCurrency,
  BusinessExpenseCategory,
  BusinessInvoice,
  BusinessOverviewSummary,
  BusinessPayment,
  PriceCalculatorInput,
  PriceCalculatorResult,
} from "../../types/business";

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount: number, currency: BusinessCurrency = "NPR"): string {
  const rounded = roundMoney(amount);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(rounded));
  const prefix = rounded < 0 ? `-${currency} ` : `${currency} `;
  return `${prefix}${formatted}`;
}

/**
 * Compute raw material procurement cost for a batch.
 * - DRYING_SERVICE: always 0 because the customer owns the cardamom.
 * - OWN_AND_SELL: uses rawPurchaseTotal if entered, else rawInputKg * rawPurchasePricePerKg,
 *   else sums RAW_MATERIAL expenses (never double-counting both).
 */
export function computeRawMaterialCost(record: BatchCommercialRecord): number {
  if (record.model === "DRYING_SERVICE") {
    return 0;
  }
  if (record.rawPurchaseTotal !== null && record.rawPurchaseTotal >= 0) {
    return roundMoney(record.rawPurchaseTotal);
  }
  if (
    record.rawPurchasePricePerKg !== null &&
    record.rawPurchasePricePerKg >= 0 &&
    record.rawInputKg > 0
  ) {
    return roundMoney(record.rawInputKg * record.rawPurchasePricePerKg);
  }
  const rawExpenses = record.expenses
    .filter((e) => e.category === "RAW_MATERIAL")
    .reduce((sum, e) => sum + e.amount, 0);
  return roundMoney(rawExpenses);
}

/**
 * Non-raw-material direct processing expenses (labour, fuel, packaging, etc.).
 */
export function computeDirectProcessingCosts(record: BatchCommercialRecord): number {
  const sum = record.expenses
    .filter((e) => e.category !== "RAW_MATERIAL")
    .reduce((acc, e) => acc + e.amount, 0);
  return roundMoney(sum);
}

export function computeInvoiceAmount(invoice: BusinessInvoice): number {
  if (invoice.status === "CANCELLED") return 0;
  if (invoice.fixedAmount !== null && invoice.fixedAmount >= 0) {
    return roundMoney(invoice.fixedAmount);
  }
  if (
    invoice.quantityKg !== null &&
    invoice.quantityKg >= 0 &&
    invoice.unitPrice !== null &&
    invoice.unitPrice >= 0
  ) {
    return roundMoney(invoice.quantityKg * invoice.unitPrice);
  }
  return 0;
}

export function computeInvoicePaidAmount(
  invoiceId: string,
  payments: BusinessPayment[]
): number {
  const sum = payments
    .filter((p) => p.direction === "CUSTOMER_RECEIPT" && p.invoiceId === invoiceId)
    .reduce((acc, p) => acc + p.amount, 0);
  return roundMoney(sum);
}

/**
 * Optional reference revenue from configured pricing fields (before or alongside invoicing).
 * Never added on top of invoicedRevenue.
 */
export function computeConfiguredRevenueEstimate(record: BatchCommercialRecord): number | null {
  if (record.model === "OWN_AND_SELL") {
    if (record.productPriceMode === "FIXED_BATCH" && record.productFixedBatchPrice !== null) {
      return roundMoney(record.productFixedBatchPrice);
    }
    if (
      record.productPriceMode === "PER_KG" &&
      record.productSalePricePerKg !== null
    ) {
      const qty = record.saleQuantityKg ?? record.driedOutputKg;
      if (qty !== null && qty >= 0) {
        return roundMoney(qty * record.productSalePricePerKg);
      }
    }
    return null;
  }

  // DRYING_SERVICE
  if (record.serviceFeeMode === "PER_BATCH" && record.serviceFeePerBatch !== null) {
    return roundMoney(record.serviceFeePerBatch);
  }
  if (
    record.serviceFeeMode === "PER_INPUT_KG" &&
    record.serviceFeePerKg !== null &&
    record.rawInputKg >= 0
  ) {
    return roundMoney(record.rawInputKg * record.serviceFeePerKg);
  }
  return null;
}

export function computeBatchEconomics(record: BatchCommercialRecord): BatchEconomicsSummary {
  const rawMaterialCost = computeRawMaterialCost(record);
  const directProcessingCosts = computeDirectProcessingCosts(record);
  const totalDirectCost =
    record.model === "OWN_AND_SELL"
      ? roundMoney(rawMaterialCost + directProcessingCosts)
      : directProcessingCosts;

  const invoicedRevenue = roundMoney(
    record.invoices.reduce((sum, inv) => sum + computeInvoiceAmount(inv), 0)
  );
  const estimatedConfiguredRevenue = computeConfiguredRevenueEstimate(record);

  const cashCollected = roundMoney(
    record.payments
      .filter((p) => p.direction === "CUSTOMER_RECEIPT")
      .reduce((sum, p) => sum + p.amount, 0)
  );

  const receivable = roundMoney(Math.max(0, invoicedRevenue - cashCollected));

  const supplierPaid = roundMoney(
    record.payments
      .filter((p) => p.direction === "SUPPLIER_PAYMENT")
      .reduce((sum, p) => sum + p.amount, 0)
  );

  const supplierPayableBase = record.model === "OWN_AND_SELL" ? rawMaterialCost : 0;
  const supplierUnpaidEstimate = roundMoney(Math.max(0, supplierPayableBase - supplierPaid));

  const grossContribution = roundMoney(invoicedRevenue - totalDirectCost);
  const grossMarginPercent =
    invoicedRevenue > 0 ? roundMoney((grossContribution / invoicedRevenue) * 100) : null;

  const costPerKgDried =
    record.driedOutputKg !== null && record.driedOutputKg > 0
      ? roundMoney(totalDirectCost / record.driedOutputKg)
      : null;

  const yieldPercent =
    record.rawInputKg > 0 && record.driedOutputKg !== null
      ? roundMoney((record.driedOutputKg / record.rawInputKg) * 100)
      : null;

  const weightDifferenceKg =
    record.driedOutputKg !== null ? roundMoney(record.rawInputKg - record.driedOutputKg) : null;

  const missingInputs: string[] = [];
  if (record.rawInputKg <= 0) {
    missingInputs.push("Raw input quantity (kg)");
  }
  if (record.driedOutputKg === null) {
    missingInputs.push("Dried output weight (kg)");
  }
  if (record.model === "OWN_AND_SELL" && rawMaterialCost <= 0) {
    missingInputs.push("Raw cardamom purchase cost");
  }
  if (record.model === "DRYING_SERVICE" && estimatedConfiguredRevenue === null && invoicedRevenue === 0) {
    missingInputs.push("Drying service fee configuration");
  }
  if (invoicedRevenue === 0) {
    missingInputs.push("Issued sale or service invoice");
  }

  return {
    rawMaterialCost,
    directProcessingCosts,
    totalDirectCost,
    invoicedRevenue,
    estimatedConfiguredRevenue,
    cashCollected,
    receivable,
    supplierPaid,
    supplierUnpaidEstimate,
    grossContribution,
    grossMarginPercent,
    costPerKgDried,
    yieldPercent,
    weightDifferenceKg,
    missingInputs,
  };
}

export function computeSuggestedPrice(
  input: PriceCalculatorInput
): { ok: true; result: PriceCalculatorResult } | { ok: false; error: string } {
  const {
    rawInputKg,
    rawPurchaseRatePerKg,
    processingCostPerBatch,
    packagingTransportTestingCost,
    expectedSaleableOutputKg,
    targetMarginPercent,
  } = input;

  const numericFields = [
    rawInputKg,
    rawPurchaseRatePerKg,
    processingCostPerBatch,
    packagingTransportTestingCost,
    expectedSaleableOutputKg,
    targetMarginPercent,
  ];
  if (numericFields.some((n) => !Number.isFinite(n))) {
    return { ok: false, error: "All calculator inputs must be valid numbers." };
  }
  if (rawInputKg < 0 || rawPurchaseRatePerKg < 0 || processingCostPerBatch < 0 || packagingTransportTestingCost < 0) {
    return { ok: false, error: "Costs and quantities cannot be negative." };
  }
  if (expectedSaleableOutputKg <= 0) {
    return { ok: false, error: "Expected saleable dried output (kg) must be greater than 0." };
  }
  if (targetMarginPercent <= 0 || targetMarginPercent >= 100) {
    return {
      ok: false,
      error: "Target gross margin must be greater than 0% and strictly less than 100%.",
    };
  }

  const rawMaterialCost = roundMoney(rawInputKg * rawPurchaseRatePerKg);
  const totalCost = roundMoney(rawMaterialCost + processingCostPerBatch + packagingTransportTestingCost);
  const unitCostPerKg = roundMoney(totalCost / expectedSaleableOutputKg);
  const rawSuggested = (totalCost / expectedSaleableOutputKg) / (1 - targetMarginPercent / 100);
  const suggestedSellingPricePerKg = roundMoney(rawSuggested);
  const estimatedProfitPerKg = roundMoney(suggestedSellingPricePerKg - unitCostPerKg);
  const estimatedBatchRevenue = roundMoney(suggestedSellingPricePerKg * expectedSaleableOutputKg);
  const estimatedBatchContribution = roundMoney(estimatedBatchRevenue - totalCost);

  return {
    ok: true,
    result: {
      rawMaterialCost,
      totalCost,
      unitCostPerKg,
      suggestedSellingPricePerKg,
      estimatedProfitPerKg,
      estimatedBatchRevenue,
      estimatedBatchContribution,
    },
  };
}

/**
 * Aggregate overview KPIs from real (non-DEMO) records in the base currency.
 * Demo rows are excluded from live financial totals so demo data never inflates business KPIs.
 */
export function computeBusinessOverview(
  records: BatchCommercialRecord[],
  baseCurrency: BusinessCurrency
): BusinessOverviewSummary {
  const demoBatchesExcluded = records.filter((r) => r.source === "DEMO").length;
  const nonDemo = records.filter((r) => r.source !== "DEMO");

  let activeBatches = 0;
  let completedBatches = 0;
  let totalRawInputKg = 0;
  let totalDriedOutputKg = 0;
  let totalInvoicedRevenue = 0;
  let totalDirectCost = 0;
  let totalCashCollected = 0;
  let totalReceivable = 0;
  let totalSupplierUnpaid = 0;
  let skippedCurrencyRecords = 0;

  const categoryTotals = new Map<BusinessExpenseCategory | "RAW_PROCUREMENT", number>();

  for (const record of nonDemo) {
    if (record.status === "DRAFT" || record.status === "IN_PROGRESS") {
      activeBatches += 1;
    } else if (record.status === "COMPLETED") {
      completedBatches += 1;
    }

    if (record.status === "CANCELLED") {
      continue;
    }

    const rate =
      record.currency === baseCurrency
        ? 1
        : record.conversionRateToBase && record.conversionRateToBase > 0
          ? record.conversionRateToBase
          : null;

    if (rate === null) {
      skippedCurrencyRecords += 1;
      continue;
    }

    totalRawInputKg += record.rawInputKg;
    if (record.driedOutputKg !== null) {
      totalDriedOutputKg += record.driedOutputKg;
    }

    const econ = computeBatchEconomics(record);
    totalInvoicedRevenue += econ.invoicedRevenue * rate;
    totalDirectCost += econ.totalDirectCost * rate;
    totalCashCollected += econ.cashCollected * rate;
    totalReceivable += econ.receivable * rate;
    totalSupplierUnpaid += econ.supplierUnpaidEstimate * rate;

    if (econ.rawMaterialCost > 0) {
      categoryTotals.set(
        "RAW_PROCUREMENT",
        (categoryTotals.get("RAW_PROCUREMENT") ?? 0) + econ.rawMaterialCost * rate
      );
    }
    for (const expense of record.expenses) {
      if (expense.category === "RAW_MATERIAL") continue;
      categoryTotals.set(
        expense.category,
        (categoryTotals.get(expense.category) ?? 0) + expense.amount * rate
      );
    }
  }

  const costByCategory = Array.from(categoryTotals.entries())
    .map(([category, amount]) => ({ category, amount: roundMoney(amount) }))
    .sort((a, b) => b.amount - a.amount);

  return {
    baseCurrency,
    totalBatches: nonDemo.length,
    activeBatches,
    completedBatches,
    demoBatchesExcluded,
    totalRawInputKg: roundMoney(totalRawInputKg),
    totalDriedOutputKg: roundMoney(totalDriedOutputKg),
    totalInvoicedRevenue: roundMoney(totalInvoicedRevenue),
    totalDirectCost: roundMoney(totalDirectCost),
    totalGrossContribution: roundMoney(totalInvoicedRevenue - totalDirectCost),
    totalCashCollected: roundMoney(totalCashCollected),
    totalReceivable: roundMoney(totalReceivable),
    totalSupplierUnpaid: roundMoney(totalSupplierUnpaid),
    costByCategory,
    skippedCurrencyRecords,
  };
}
