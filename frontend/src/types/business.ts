export type CommercialModel = "OWN_AND_SELL" | "DRYING_SERVICE";

export type BusinessCurrency = "NPR" | "INR" | "USD";

export type CommercialRecordStatus = "DRAFT" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type InvoiceStatus = "DRAFT" | "ISSUED" | "PARTIALLY_PAID" | "PAID" | "CANCELLED";

export type RecordSource = "LIVE_LINKED" | "MANUAL_LINKED" | "DEMO";

export type BusinessExpenseCategory =
  | "RAW_MATERIAL"
  | "LABOUR"
  | "FUEL"
  | "ENERGY"
  | "PACKAGING"
  | "TRANSPORT"
  | "LAB_TESTING"
  | "CERTIFICATION"
  | "STORAGE_HANDLING"
  | "EQUIPMENT_ALLOCATION"
  | "OTHER";

export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "MOBILE_WALLET" | "OTHER";

export interface BusinessExpense {
  id: string;
  batchId: string;
  category: BusinessExpenseCategory;
  description: string;
  amount: number;
  currency: BusinessCurrency;
  occurredAt: number;
  paidAmount?: number;
  notes?: string;
}

export interface BusinessInvoice {
  id: string;
  batchId: string;
  kind: "PRODUCT_SALE" | "DRYING_SERVICE";
  buyerName: string;
  invoiceNumber: string;
  quantityKg: number | null;
  unitPrice: number | null;
  fixedAmount: number | null;
  currency: BusinessCurrency;
  issuedAt: number;
  status: InvoiceStatus;
  notes?: string;
}

export interface BusinessPayment {
  id: string;
  batchId: string;
  invoiceId: string | null;
  direction: "CUSTOMER_RECEIPT" | "SUPPLIER_PAYMENT";
  partyName: string;
  amount: number;
  currency: BusinessCurrency;
  paidAt: number;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
}

export interface BatchCommercialRecord {
  id: string;
  batchId: string;
  batchLabel: string;
  model: CommercialModel;
  status: CommercialRecordStatus;
  currency: BusinessCurrency;
  /** Optional manual rate to base currency captured at record creation/update. */
  conversionRateToBase?: number | null;
  createdAt: number;
  updatedAt: number;
  rawInputKg: number;
  driedOutputKg: number | null;
  supplierName: string | null;
  customerName: string | null;
  rawPurchasePricePerKg: number | null;
  rawPurchaseTotal: number | null;
  serviceFeeMode: "PER_BATCH" | "PER_INPUT_KG" | null;
  serviceFeePerBatch: number | null;
  serviceFeePerKg: number | null;
  productPriceMode: "PER_KG" | "FIXED_BATCH" | null;
  productSalePricePerKg: number | null;
  productFixedBatchPrice: number | null;
  saleQuantityKg: number | null;
  expenses: BusinessExpense[];
  invoices: BusinessInvoice[];
  payments: BusinessPayment[];
  notes: string;
  source: RecordSource;
}

export interface BusinessSettings {
  businessName: string;
  baseCurrency: BusinessCurrency;
  defaultTargetMarginPercent: number;
  /** Optional manually entered rates to base currency (no live FX API). */
  manualRatesToBase: Partial<Record<BusinessCurrency, number>>;
}

export interface BusinessStore {
  version: 1;
  settings: BusinessSettings;
  records: BatchCommercialRecord[];
}

export interface BatchEconomicsSummary {
  rawMaterialCost: number;
  directProcessingCosts: number;
  totalDirectCost: number;
  invoicedRevenue: number;
  estimatedConfiguredRevenue: number | null;
  cashCollected: number;
  receivable: number;
  supplierPaid: number;
  supplierUnpaidEstimate: number;
  grossContribution: number;
  grossMarginPercent: number | null;
  costPerKgDried: number | null;
  yieldPercent: number | null;
  weightDifferenceKg: number | null;
  missingInputs: string[];
}

export interface BusinessOverviewSummary {
  baseCurrency: BusinessCurrency;
  totalBatches: number;
  activeBatches: number;
  completedBatches: number;
  demoBatchesExcluded: number;
  totalRawInputKg: number;
  totalDriedOutputKg: number;
  totalInvoicedRevenue: number;
  totalDirectCost: number;
  totalGrossContribution: number;
  totalCashCollected: number;
  totalReceivable: number;
  totalSupplierUnpaid: number;
  costByCategory: Array<{ category: BusinessExpenseCategory | "RAW_PROCUREMENT"; amount: number }>;
  skippedCurrencyRecords: number;
}

export interface PriceCalculatorInput {
  rawInputKg: number;
  rawPurchaseRatePerKg: number;
  processingCostPerBatch: number;
  packagingTransportTestingCost: number;
  expectedSaleableOutputKg: number;
  targetMarginPercent: number;
}

export interface PriceCalculatorResult {
  rawMaterialCost: number;
  totalCost: number;
  unitCostPerKg: number;
  suggestedSellingPricePerKg: number;
  estimatedProfitPerKg: number;
  estimatedBatchRevenue: number;
  estimatedBatchContribution: number;
}
