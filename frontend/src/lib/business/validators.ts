import { z } from "zod";

const nonNegFinite = z.number().finite().min(0).max(1_000_000_000);
const posFinite = z.number().finite().gt(0).max(1_000_000_000);

export const commercialModelSchema = z.enum(["OWN_AND_SELL", "DRYING_SERVICE"]);
export const businessCurrencySchema = z.enum(["NPR", "INR", "USD"]);
export const commercialStatusSchema = z.enum([
  "DRAFT",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);
export const expenseCategorySchema = z.enum([
  "RAW_MATERIAL",
  "LABOUR",
  "FUEL",
  "ENERGY",
  "PACKAGING",
  "TRANSPORT",
  "LAB_TESTING",
  "CERTIFICATION",
  "STORAGE_HANDLING",
  "EQUIPMENT_ALLOCATION",
  "OTHER",
]);
export const paymentMethodSchema = z.enum([
  "CASH",
  "BANK_TRANSFER",
  "MOBILE_WALLET",
  "OTHER",
]);

export const createRecordSchema = z.object({
  batchId: z.string().trim().min(1, "Batch ID is required").max(80),
  batchLabel: z.string().trim().max(120).optional().default(""),
  model: commercialModelSchema,
  status: commercialStatusSchema.optional().default("IN_PROGRESS"),
  currency: businessCurrencySchema.optional(),
  conversionRateToBase: posFinite.nullable().optional(),
  rawInputKg: nonNegFinite,
  driedOutputKg: nonNegFinite.nullable().optional(),
  supplierName: z.string().trim().max(120).nullable().optional(),
  customerName: z.string().trim().max(120).nullable().optional(),
  rawPurchasePricePerKg: nonNegFinite.nullable().optional(),
  rawPurchaseTotal: nonNegFinite.nullable().optional(),
  serviceFeeMode: z.enum(["PER_BATCH", "PER_INPUT_KG"]).nullable().optional(),
  serviceFeePerBatch: nonNegFinite.nullable().optional(),
  serviceFeePerKg: nonNegFinite.nullable().optional(),
  productPriceMode: z.enum(["PER_KG", "FIXED_BATCH"]).nullable().optional(),
  productSalePricePerKg: nonNegFinite.nullable().optional(),
  productFixedBatchPrice: nonNegFinite.nullable().optional(),
  saleQuantityKg: nonNegFinite.nullable().optional(),
  notes: z.string().trim().max(2000).optional().default(""),
  isDemo: z.boolean().optional().default(false),
});

export const updateRecordSchema = z.object({
  batchLabel: z.string().trim().max(120).optional(),
  model: commercialModelSchema.optional(),
  status: commercialStatusSchema.optional(),
  currency: businessCurrencySchema.optional(),
  conversionRateToBase: posFinite.nullable().optional(),
  rawInputKg: nonNegFinite.optional(),
  driedOutputKg: nonNegFinite.nullable().optional(),
  supplierName: z.string().trim().max(120).nullable().optional(),
  customerName: z.string().trim().max(120).nullable().optional(),
  rawPurchasePricePerKg: nonNegFinite.nullable().optional(),
  rawPurchaseTotal: nonNegFinite.nullable().optional(),
  serviceFeeMode: z.enum(["PER_BATCH", "PER_INPUT_KG"]).nullable().optional(),
  serviceFeePerBatch: nonNegFinite.nullable().optional(),
  serviceFeePerKg: nonNegFinite.nullable().optional(),
  productPriceMode: z.enum(["PER_KG", "FIXED_BATCH"]).nullable().optional(),
  productSalePricePerKg: nonNegFinite.nullable().optional(),
  productFixedBatchPrice: nonNegFinite.nullable().optional(),
  saleQuantityKg: nonNegFinite.nullable().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const createExpenseSchema = z.object({
  category: expenseCategorySchema,
  description: z.string().trim().min(1, "Description is required").max(200),
  amount: posFinite,
  occurredAt: z.number().finite().positive().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const deleteExpenseSchema = z.object({
  expenseId: z.string().trim().min(1),
});

export const createInvoiceSchema = z
  .object({
    kind: z.enum(["PRODUCT_SALE", "DRYING_SERVICE"]),
    buyerName: z.string().trim().min(1, "Buyer name is required").max(120),
    invoiceNumber: z.string().trim().min(1, "Invoice number is required").max(60),
    quantityKg: posFinite.nullable().optional(),
    unitPrice: nonNegFinite.nullable().optional(),
    fixedAmount: nonNegFinite.nullable().optional(),
    issuedAt: z.number().finite().positive().optional(),
    status: z.enum(["DRAFT", "ISSUED"]).optional().default("ISSUED"),
    notes: z.string().trim().max(500).optional(),
  })
  .refine(
    (data) =>
      (data.fixedAmount !== null && data.fixedAmount !== undefined) ||
      (data.quantityKg !== null &&
        data.quantityKg !== undefined &&
        data.unitPrice !== null &&
        data.unitPrice !== undefined),
    {
      message: "Provide either fixedAmount or both quantityKg and unitPrice.",
    }
  );

export const createPaymentSchema = z.object({
  invoiceId: z.string().trim().min(1).nullable().optional(),
  direction: z.enum(["CUSTOMER_RECEIPT", "SUPPLIER_PAYMENT"]),
  partyName: z.string().trim().min(1, "Party name is required").max(120),
  amount: posFinite,
  paidAt: z.number().finite().positive().optional(),
  method: paymentMethodSchema.optional().default("CASH"),
  reference: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updateSettingsSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(120),
  baseCurrency: businessCurrencySchema,
  defaultTargetMarginPercent: z.number().finite().gt(0).lt(100),
  manualRatesToBase: z
    .object({
      NPR: posFinite.optional(),
      INR: posFinite.optional(),
      USD: posFinite.optional(),
    })
    .optional(),
});
