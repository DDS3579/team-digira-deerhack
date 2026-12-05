import test from "node:test";
import assert from "node:assert/strict";
import {
  computeBatchEconomics,
  computeBusinessOverview,
  computeSuggestedPrice,
} from "../calculations";
import type { BatchCommercialRecord } from "../../../types/business";

function makeBaseRecord(overrides: Partial<BatchCommercialRecord> = {}): BatchCommercialRecord {
  return {
    id: "rec-1",
    batchId: "BATCH-TEST-01",
    batchLabel: "Test Batch",
    model: "OWN_AND_SELL",
    status: "IN_PROGRESS",
    currency: "NPR",
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    rawInputKg: 100,
    driedOutputKg: 20,
    supplierName: "Ilam Co-op",
    customerName: "Kathmandu Spice Traders",
    rawPurchasePricePerKg: 800,
    rawPurchaseTotal: null,
    serviceFeeMode: null,
    serviceFeePerBatch: null,
    serviceFeePerKg: null,
    productPriceMode: "PER_KG",
    productSalePricePerKg: 5000,
    productFixedBatchPrice: null,
    saleQuantityKg: 20,
    expenses: [],
    invoices: [],
    payments: [],
    notes: "",
    source: "LIVE_LINKED",
    ...overrides,
  };
}

test("OWN_AND_SELL sanity calculation matches Section 11 example", () => {
  const record = makeBaseRecord({
    expenses: [
      {
        id: "exp-1",
        batchId: "BATCH-TEST-01",
        category: "LABOUR",
        description: "Kiln labour + fuel + packaging",
        amount: 10000,
        currency: "NPR",
        occurredAt: 1700000000000,
      },
    ],
    invoices: [
      {
        id: "inv-1",
        batchId: "BATCH-TEST-01",
        kind: "PRODUCT_SALE",
        buyerName: "Kathmandu Spice Traders",
        invoiceNumber: "INV-001",
        quantityKg: 20,
        unitPrice: 5000,
        fixedAmount: null,
        currency: "NPR",
        issuedAt: 1700000000000,
        status: "ISSUED",
      },
    ],
    payments: [
      {
        id: "pay-1",
        batchId: "BATCH-TEST-01",
        invoiceId: "inv-1",
        direction: "CUSTOMER_RECEIPT",
        partyName: "Kathmandu Spice Traders",
        amount: 40000,
        currency: "NPR",
        paidAt: 1700000000000,
        method: "BANK_TRANSFER",
      },
    ],
  });

  const econ = computeBatchEconomics(record);
  assert.equal(econ.rawMaterialCost, 80000);
  assert.equal(econ.directProcessingCosts, 10000);
  assert.equal(econ.totalDirectCost, 90000);
  assert.equal(econ.invoicedRevenue, 100000);
  assert.equal(econ.cashCollected, 40000);
  assert.equal(econ.receivable, 60000);
  assert.equal(econ.grossContribution, 10000);
  assert.equal(econ.grossMarginPercent, 10);
  assert.equal(econ.costPerKgDried, 4500);
  assert.equal(econ.yieldPercent, 20);
  assert.equal(econ.weightDifferenceKg, 80);
});

test("DRYING_SERVICE excludes customer crop value from operator cost and revenue", () => {
  const record = makeBaseRecord({
    model: "DRYING_SERVICE",
    rawPurchasePricePerKg: 900, // even if stale/set, must be ignored in DRYING_SERVICE
    serviceFeeMode: "PER_INPUT_KG",
    serviceFeePerKg: 120,
    expenses: [
      {
        id: "exp-1",
        batchId: "BATCH-TEST-01",
        category: "FUEL",
        description: "Firewood",
        amount: 3500,
        currency: "NPR",
        occurredAt: 1700000000000,
      },
    ],
    invoices: [
      {
        id: "inv-1",
        batchId: "BATCH-TEST-01",
        kind: "DRYING_SERVICE",
        buyerName: "Farmer Group",
        invoiceNumber: "SRV-001",
        quantityKg: 100,
        unitPrice: 120,
        fixedAmount: null,
        currency: "NPR",
        issuedAt: 1700000000000,
        status: "ISSUED",
      },
    ],
  });

  const econ = computeBatchEconomics(record);
  assert.equal(econ.rawMaterialCost, 0);
  assert.equal(econ.totalDirectCost, 3500);
  assert.equal(econ.invoicedRevenue, 12000);
  assert.equal(econ.grossContribution, 8500);
});

test("Negative contribution is preserved and never hidden", () => {
  const record = makeBaseRecord({
    rawInputKg: 100,
    rawPurchaseTotal: 95000,
    expenses: [
      {
        id: "exp-1",
        batchId: "BATCH-TEST-01",
        category: "TRANSPORT",
        description: "Truck",
        amount: 10000,
        currency: "NPR",
        occurredAt: 1700000000000,
      },
    ],
    invoices: [
      {
        id: "inv-1",
        batchId: "BATCH-TEST-01",
        kind: "PRODUCT_SALE",
        buyerName: "Buyer",
        invoiceNumber: "INV-2",
        quantityKg: null,
        unitPrice: null,
        fixedAmount: 80000,
        currency: "NPR",
        issuedAt: 1700000000000,
        status: "ISSUED",
      },
    ],
  });

  const econ = computeBatchEconomics(record);
  assert.equal(econ.grossContribution, -25000);
  assert.ok(econ.grossMarginPercent !== null && econ.grossMarginPercent < 0);
});

test("Pricing calculator uses margin formula and rejects >= 100% margin or <= 0 output", () => {
  const valid = computeSuggestedPrice({
    rawInputKg: 100,
    rawPurchaseRatePerKg: 800,
    processingCostPerBatch: 6000,
    packagingTransportTestingCost: 4000,
    expectedSaleableOutputKg: 20,
    targetMarginPercent: 20,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.result.totalCost, 90000);
    assert.equal(valid.result.unitCostPerKg, 4500);
    // 4500 / (1 - 0.20) = 5625
    assert.equal(valid.result.suggestedSellingPricePerKg, 5625);
  }

  const invalidMargin = computeSuggestedPrice({
    rawInputKg: 100,
    rawPurchaseRatePerKg: 800,
    processingCostPerBatch: 0,
    packagingTransportTestingCost: 0,
    expectedSaleableOutputKg: 20,
    targetMarginPercent: 100,
  });
  assert.equal(invalidMargin.ok, false);

  const zeroOutput = computeSuggestedPrice({
    rawInputKg: 100,
    rawPurchaseRatePerKg: 800,
    processingCostPerBatch: 0,
    packagingTransportTestingCost: 0,
    expectedSaleableOutputKg: 0,
    targetMarginPercent: 20,
  });
  assert.equal(zeroOutput.ok, false);
});

test("Business overview excludes DEMO records from live totals", () => {
  const live = makeBaseRecord({ id: "live-1", source: "LIVE_LINKED" });
  const demo = makeBaseRecord({
    id: "demo-1",
    batchId: "DEMO-01",
    source: "DEMO",
    invoices: [
      {
        id: "inv-demo",
        batchId: "DEMO-01",
        kind: "PRODUCT_SALE",
        buyerName: "Demo",
        invoiceNumber: "D-1",
        quantityKg: null,
        unitPrice: null,
        fixedAmount: 999999,
        currency: "NPR",
        issuedAt: 1700000000000,
        status: "ISSUED",
      },
    ],
  });

  const overview = computeBusinessOverview([live, demo], "NPR");
  assert.equal(overview.totalBatches, 1);
  assert.equal(overview.demoBatchesExcluded, 1);
  assert.equal(overview.totalInvoicedRevenue, 0);
});
