"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  FileText,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CommercialModelBadge,
  CommercialStatusBadge,
  InvoiceStatusBadge,
  RecordSourceBadge,
} from "@/components/business/BusinessBadges";
import {
  computeInvoiceAmount,
  computeInvoicePaidAmount,
  formatCurrency,
} from "@/lib/business/calculations";
import {
  addBusinessExpense,
  addBusinessInvoice,
  addBusinessPayment,
  deleteBusinessExpense,
  fetchBusinessRecord,
  updateBusinessRecord,
  type RecordDetailResponse,
} from "@/lib/business/client";
import type {
  BusinessExpenseCategory,
  CommercialRecordStatus,
  PaymentMethod,
} from "@/types/business";

const EXPENSE_CATEGORIES: BusinessExpenseCategory[] = [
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
  "RAW_MATERIAL",
];

export default function BusinessBatchDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(params);
  const decodedBatchId = decodeURIComponent(batchId);

  const [data, setData] = useState<RecordDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Summary / edit state
  const [batchLabel, setBatchLabel] = useState("");
  const [status, setStatus] = useState<CommercialRecordStatus>("IN_PROGRESS");
  const [rawInputKg, setRawInputKg] = useState("");
  const [driedOutputKg, setDriedOutputKg] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");

  // Raw purchase / pricing config
  const [rawPurchaseRate, setRawPurchaseRate] = useState("");
  const [rawPurchaseTotal, setRawPurchaseTotal] = useState("");
  const [productPriceMode, setProductPriceMode] = useState<"PER_KG" | "FIXED_BATCH">("PER_KG");
  const [productSalePricePerKg, setProductSalePricePerKg] = useState("");
  const [productFixedBatchPrice, setProductFixedBatchPrice] = useState("");
  const [saleQuantityKg, setSaleQuantityKg] = useState("");
  const [serviceFeeMode, setServiceFeeMode] = useState<"PER_BATCH" | "PER_INPUT_KG">("PER_INPUT_KG");
  const [serviceFeePerBatch, setServiceFeePerBatch] = useState("");
  const [serviceFeePerKg, setServiceFeePerKg] = useState("");

  // Add expense state
  const [expCategory, setExpCategory] = useState<BusinessExpenseCategory>("LABOUR");
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");

  // Add invoice state
  const [invNumber, setInvNumber] = useState("");
  const [invBuyer, setInvBuyer] = useState("");
  const [invQtyKg, setInvQtyKg] = useState("");
  const [invUnitPrice, setInvUnitPrice] = useState("");
  const [invFixedAmount, setInvFixedAmount] = useState("");

  // Add payment state
  const [payDirection, setPayDirection] = useState<"CUSTOMER_RECEIPT" | "SUPPLIER_PAYMENT">(
    "CUSTOMER_RECEIPT"
  );
  const [payInvoiceId, setPayInvoiceId] = useState("");
  const [payParty, setPayParty] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("CASH");
  const [payRef, setPayRef] = useState("");

  const syncFormFromRecord = useCallback((res: RecordDetailResponse) => {
    const r = res.record;
    setBatchLabel(r.batchLabel);
    setStatus(r.status);
    setRawInputKg(String(r.rawInputKg));
    setDriedOutputKg(r.driedOutputKg !== null ? String(r.driedOutputKg) : "");
    setSupplierName(r.supplierName ?? "");
    setCustomerName(r.customerName ?? "");
    setNotes(r.notes ?? "");

    setRawPurchaseRate(r.rawPurchasePricePerKg !== null ? String(r.rawPurchasePricePerKg) : "");
    setRawPurchaseTotal(r.rawPurchaseTotal !== null ? String(r.rawPurchaseTotal) : "");
    setProductPriceMode(r.productPriceMode ?? "PER_KG");
    setProductSalePricePerKg(
      r.productSalePricePerKg !== null ? String(r.productSalePricePerKg) : ""
    );
    setProductFixedBatchPrice(
      r.productFixedBatchPrice !== null ? String(r.productFixedBatchPrice) : ""
    );
    setSaleQuantityKg(r.saleQuantityKg !== null ? String(r.saleQuantityKg) : "");
    setServiceFeeMode(r.serviceFeeMode ?? "PER_INPUT_KG");
    setServiceFeePerBatch(r.serviceFeePerBatch !== null ? String(r.serviceFeePerBatch) : "");
    setServiceFeePerKg(r.serviceFeePerKg !== null ? String(r.serviceFeePerKg) : "");

    setInvBuyer(r.customerName ?? "");
    setInvNumber(`INV-${r.batchId}-${r.invoices.length + 1}`);
    setPayParty(r.customerName ?? "");
    if (r.invoices.length > 0 && !payInvoiceId) {
      setPayInvoiceId(r.invoices[r.invoices.length - 1].id);
    }
  }, [payInvoiceId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchBusinessRecord(decodedBatchId);
      setData(res);
      syncFormFromRecord(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load batch record.");
    } finally {
      setLoading(false);
    }
  }, [decodedBatchId, syncFormFromRecord]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function handleSaveSummary(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setActionMsg(null);
    const parsedRaw = Number(rawInputKg);
    const parsedDried = driedOutputKg.trim() ? Number(driedOutputKg) : null;
    if (!Number.isFinite(parsedRaw) || parsedRaw < 0) {
      setError("Raw input kg must be a non-negative number.");
      return;
    }
    if (parsedDried !== null && (!Number.isFinite(parsedDried) || parsedDried < 0)) {
      setError("Dried output kg must be a non-negative number.");
      return;
    }
    try {
      await updateBusinessRecord(decodedBatchId, {
        batchLabel: batchLabel.trim() || decodedBatchId,
        status,
        rawInputKg: parsedRaw,
        driedOutputKg: parsedDried,
        supplierName: supplierName.trim() || null,
        customerName: customerName.trim() || null,
        notes,
      });
      setActionMsg("Summary updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update summary.");
    }
  }

  async function handleSaveProcurement(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setActionMsg(null);
    const rate = rawPurchaseRate.trim() ? Number(rawPurchaseRate) : null;
    const total = rawPurchaseTotal.trim() ? Number(rawPurchaseTotal) : null;
    if (rate !== null && (!Number.isFinite(rate) || rate < 0)) {
      setError("Purchase rate per kg must be non-negative.");
      return;
    }
    if (total !== null && (!Number.isFinite(total) || total < 0)) {
      setError("Fixed raw purchase total must be non-negative.");
      return;
    }
    try {
      await updateBusinessRecord(decodedBatchId, {
        rawPurchasePricePerKg: rate,
        rawPurchaseTotal: total,
      });
      setActionMsg("Raw procurement cost updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update procurement cost.");
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setActionMsg(null);
    const amount = Number(expAmount);
    if (!expDesc.trim()) {
      setError("Expense description is required.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Expense amount must be greater than 0.");
      return;
    }
    try {
      await addBusinessExpense(decodedBatchId, {
        category: expCategory,
        description: expDesc.trim(),
        amount,
      });
      setExpDesc("");
      setExpAmount("");
      setActionMsg("Expense added.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add expense.");
    }
  }

  async function handleDeleteExpense(expenseId: string) {
    if (!window.confirm("Delete this expense line? This cannot be undone.")) return;
    setError(null);
    setActionMsg(null);
    try {
      await deleteBusinessExpense(decodedBatchId, expenseId);
      setActionMsg("Expense removed.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete expense.");
    }
  }

  async function handleSavePricing(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setActionMsg(null);
    if (!data) return;

    try {
      if (data.record.model === "OWN_AND_SELL") {
        await updateBusinessRecord(decodedBatchId, {
          productPriceMode,
          productSalePricePerKg: productSalePricePerKg.trim()
            ? Number(productSalePricePerKg)
            : null,
          productFixedBatchPrice: productFixedBatchPrice.trim()
            ? Number(productFixedBatchPrice)
            : null,
          saleQuantityKg: saleQuantityKg.trim() ? Number(saleQuantityKg) : null,
        });
      } else {
        await updateBusinessRecord(decodedBatchId, {
          serviceFeeMode,
          serviceFeePerBatch: serviceFeePerBatch.trim() ? Number(serviceFeePerBatch) : null,
          serviceFeePerKg: serviceFeePerKg.trim() ? Number(serviceFeePerKg) : null,
        });
      }
      setActionMsg("Pricing configuration saved.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save pricing.");
    }
  }

  async function handleIssueInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setError(null);
    setActionMsg(null);

    const qty = invQtyKg.trim() ? Number(invQtyKg) : null;
    const unit = invUnitPrice.trim() ? Number(invUnitPrice) : null;
    const fixed = invFixedAmount.trim() ? Number(invFixedAmount) : null;

    if (!invBuyer.trim() || !invNumber.trim()) {
      setError("Buyer name and invoice number are required.");
      return;
    }

    try {
      await addBusinessInvoice(decodedBatchId, {
        kind: data.record.model === "OWN_AND_SELL" ? "PRODUCT_SALE" : "DRYING_SERVICE",
        buyerName: invBuyer.trim(),
        invoiceNumber: invNumber.trim(),
        quantityKg: fixed === null ? qty : null,
        unitPrice: fixed === null ? unit : null,
        fixedAmount: fixed,
        status: "ISSUED",
      });
      setInvQtyKg("");
      setInvUnitPrice("");
      setInvFixedAmount("");
      setActionMsg("Invoice issued.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to issue invoice.");
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setActionMsg(null);
    const amount = Number(payAmount);
    if (!payParty.trim() || !Number.isFinite(amount) || amount <= 0) {
      setError("Party name and positive payment amount are required.");
      return;
    }
    try {
      await addBusinessPayment(decodedBatchId, {
        invoiceId: payDirection === "CUSTOMER_RECEIPT" && payInvoiceId ? payInvoiceId : null,
        direction: payDirection,
        partyName: payParty.trim(),
        amount,
        method: payMethod,
        reference: payRef.trim() || undefined,
      });
      setPayAmount("");
      setPayRef("");
      setActionMsg("Payment recorded.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record payment.");
    }
  }

  if (loading && !data) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-slate-500">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Loading batch economics for {decodedBatchId}...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <Link href="/business/batches" className={buttonVariants({ variant: "outline", size: "sm" })}>
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Back to Register
        </Link>
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle>Record Not Found</AlertTitle>
          <AlertDescription className="text-xs">
            {error ?? `No commercial record exists for "${decodedBatchId}".`}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const { record, economics } = data;
  const currency = record.currency;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/business/batches"
            className="inline-flex items-center text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="mr-1 h-3.5 w-3.5" />
            Batch Economics Register
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-2xl font-bold text-slate-900">{record.batchId}</h1>
            <CommercialModelBadge model={record.model} />
            <CommercialStatusBadge status={record.status} />
            <RecordSourceBadge source={record.source} />
          </div>
          {record.batchLabel !== record.batchId && (
            <p className="text-xs text-slate-500">{record.batchLabel}</p>
          )}
        </div>

        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      {actionMsg && (
        <Alert className="border-emerald-300 bg-emerald-50 text-emerald-900">
          <AlertDescription className="text-xs font-medium">{actionMsg}</AlertDescription>
        </Alert>
      )}

      {economics.missingInputs.length > 0 && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle className="text-xs font-semibold">Missing Commercial Inputs</AlertTitle>
          <AlertDescription className="text-xs">
            Still missing: {economics.missingInputs.join(", ")}.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-white">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">Total Direct Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold font-mono">
              {formatCurrency(economics.totalDirectCost, currency)}
            </div>
            <p className="text-[11px] text-slate-500">
              {record.model === "OWN_AND_SELL"
                ? `Raw ${formatCurrency(economics.rawMaterialCost, currency)} + Other ${formatCurrency(economics.directProcessingCosts, currency)}`
                : "Direct operator expenses only"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">Invoiced Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold font-mono">
              {formatCurrency(economics.invoicedRevenue, currency)}
            </div>
            <p className="text-[11px] text-slate-500">
              Collected: {formatCurrency(economics.cashCollected, currency)} · Due:{" "}
              {formatCurrency(economics.receivable, currency)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">
              Est. Gross Contribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-lg font-bold font-mono ${
                economics.grossContribution < 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              {formatCurrency(economics.grossContribution, currency)}
            </div>
            <p className="text-[11px] text-slate-500">
              Margin:{" "}
              {economics.grossMarginPercent !== null ? `${economics.grossMarginPercent}%` : "—"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">
              Unit Cost &amp; Physical Yield
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold font-mono">
              {economics.costPerKgDried !== null
                ? `${formatCurrency(economics.costPerKgDried, currency)}/kg`
                : "—"}
            </div>
            <p className="text-[11px] text-slate-500">
              Yield: {economics.yieldPercent !== null ? `${economics.yieldPercent}%` : "—"} (not
              moisture %)
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="summary" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="summary">1. Summary</TabsTrigger>
          <TabsTrigger value="costs">2. Costs ({record.expenses.length})</TabsTrigger>
          <TabsTrigger value="pricing">3. Pricing &amp; Invoices ({record.invoices.length})</TabsTrigger>
          <TabsTrigger value="payments">4. Payments ({record.payments.length})</TabsTrigger>
          <TabsTrigger value="evidence">5. Process Evidence</TabsTrigger>
        </TabsList>

        <TabsContent value="summary">
          <Card className="bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Batch Commercial Summary</CardTitle>
              <CardDescription className="text-xs">
                Update quantities, status, parties, and operator notes.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSummary} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="sum-label" className="text-xs">Short Label</Label>
                    <Input
                      id="sum-label"
                      value={batchLabel}
                      onChange={(e) => setBatchLabel(e.target.value)}
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="sum-status" className="text-xs">Commercial Status</Label>
                    <select
                      id="sum-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as CommercialRecordStatus)}
                      className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="DRAFT">DRAFT</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="sum-raw" className="text-xs">Raw Input (kg)</Label>
                    <Input
                      id="sum-raw"
                      type="number"
                      step="0.01"
                      min="0"
                      value={rawInputKg}
                      onChange={(e) => setRawInputKg(e.target.value)}
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="sum-dried" className="text-xs">Dried Output (kg)</Label>
                    <Input
                      id="sum-dried"
                      type="number"
                      step="0.01"
                      min="0"
                      value={driedOutputKg}
                      onChange={(e) => setDriedOutputKg(e.target.value)}
                      placeholder="Enter when weighed"
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  {record.model === "OWN_AND_SELL" && (
                    <div>
                      <Label htmlFor="sum-supplier" className="text-xs">Supplier / Farmer</Label>
                      <Input
                        id="sum-supplier"
                        value={supplierName}
                        onChange={(e) => setSupplierName(e.target.value)}
                        className="mt-1 h-9 text-xs"
                      />
                    </div>
                  )}
                  <div>
                    <Label htmlFor="sum-customer" className="text-xs">
                      {record.model === "OWN_AND_SELL" ? "Buyer / Customer" : "Crop Owner / Client"}
                    </Label>
                    <Input
                      id="sum-customer"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="sum-notes" className="text-xs">Commercial Notes</Label>
                  <Input
                    id="sum-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Quality notes, agreement terms, delivery notes..."
                    className="mt-1 h-9 text-xs"
                  />
                </div>

                <div className="flex justify-end">
                  <Button type="submit" size="sm">
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    Save Summary
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="costs" className="space-y-4">
          {record.model === "OWN_AND_SELL" ? (
            <Card className="bg-white">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">
                  Raw Cardamom Procurement ({currency})
                </CardTitle>
                <CardDescription className="text-xs">
                  Enter either per-kg rate or fixed purchase total. Fixed total overrides per-kg calculation to avoid double-counting.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveProcurement} className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="cost-rate" className="text-xs">
                      Purchase Price ({currency}/kg)
                    </Label>
                    <Input
                      id="cost-rate"
                      type="number"
                      min="0"
                      step="0.01"
                      value={rawPurchaseRate}
                      onChange={(e) => setRawPurchaseRate(e.target.value)}
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="cost-total" className="text-xs">
                      Fixed Purchase Total ({currency}, optional)
                    </Label>
                    <Input
                      id="cost-total"
                      type="number"
                      min="0"
                      step="0.01"
                      value={rawPurchaseTotal}
                      onChange={(e) => setRawPurchaseTotal(e.target.value)}
                      placeholder="Overrides rate * kg"
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button type="submit" size="sm" className="w-full sm:w-auto">
                      <Save className="mr-1.5 h-3.5 w-3.5" />
                      Save Procurement
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Alert className="border-sky-300 bg-sky-50 text-sky-950">
              <AlertTitle className="text-xs font-semibold">DRYING_SERVICE Model Active</AlertTitle>
              <AlertDescription className="text-xs">
                The customer owns the raw cardamom. Crop value is excluded from operator procurement cost (raw material cost = 0). Record only your direct processing expenses below.
              </AlertDescription>
            </Alert>
          )}

          <Card className="bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Direct Processing Expenses</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddExpense} className="grid gap-3 sm:grid-cols-4">
                <div>
                  <Label htmlFor="exp-cat" className="text-xs">Category</Label>
                  <select
                    id="exp-cat"
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as BusinessExpenseCategory)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="exp-desc" className="text-xs">Description</Label>
                  <Input
                    id="exp-desc"
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                    placeholder="e.g. Firewood & kiln operator"
                    className="mt-1 h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="exp-amt" className="text-xs">Amount ({currency})</Label>
                  <Input
                    id="exp-amt"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="mt-1 h-9 text-xs"
                    required
                  />
                </div>
                <div className="flex items-end">
                  <Button type="submit" size="sm" className="w-full">
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add Expense
                  </Button>
                </div>
              </form>

              {record.expenses.length === 0 ? (
                <p className="text-xs text-slate-500">No direct expenses recorded yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Category</TableHead>
                      <TableHead className="text-xs">Description</TableHead>
                      <TableHead className="text-xs text-right">Amount</TableHead>
                      <TableHead className="text-xs text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {record.expenses.map((exp) => (
                      <TableRow key={exp.id}>
                        <TableCell className="text-xs font-medium">
                          {exp.category.replace(/_/g, " ")}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600">{exp.description}</TableCell>
                        <TableCell className="text-xs text-right font-mono">
                          {formatCurrency(exp.amount, exp.currency)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleDeleteExpense(exp.id)}
                            aria-label="Delete expense"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pricing" className="space-y-4">
          <Card className="bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">
                {record.model === "OWN_AND_SELL"
                  ? "Product Sale Pricing Configuration"
                  : "Drying Service Fee Configuration"}
              </CardTitle>
              <CardDescription className="text-xs">
                Reference pricing used for estimates. Recorded revenue comes from issued invoices below.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSavePricing} className="grid gap-3 sm:grid-cols-4">
                {record.model === "OWN_AND_SELL" ? (
                  <>
                    <div>
                      <Label htmlFor="pr-mode" className="text-xs">Price Mode</Label>
                      <select
                        id="pr-mode"
                        value={productPriceMode}
                        onChange={(e) =>
                          setProductPriceMode(e.target.value as "PER_KG" | "FIXED_BATCH")
                        }
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"
                      >
                        <option value="PER_KG">Per kg dried</option>
                        <option value="FIXED_BATCH">Fixed batch price</option>
                      </select>
                    </div>
                    {productPriceMode === "PER_KG" ? (
                      <>
                        <div>
                          <Label htmlFor="pr-kg-rate" className="text-xs">
                            Sale Rate ({currency}/kg)
                          </Label>
                          <Input
                            id="pr-kg-rate"
                            type="number"
                            min="0"
                            step="0.01"
                            value={productSalePricePerKg}
                            onChange={(e) => setProductSalePricePerKg(e.target.value)}
                            className="mt-1 h-9 text-xs"
                          />
                        </div>
                        <div>
                          <Label htmlFor="pr-sale-qty" className="text-xs">
                            Sale Qty (kg)
                          </Label>
                          <Input
                            id="pr-sale-qty"
                            type="number"
                            min="0"
                            step="0.01"
                            value={saleQuantityKg}
                            onChange={(e) => setSaleQuantityKg(e.target.value)}
                            placeholder="Defaults to dried kg"
                            className="mt-1 h-9 text-xs"
                          />
                        </div>
                      </>
                    ) : (
                      <div>
                        <Label htmlFor="pr-fixed" className="text-xs">
                          Fixed Batch Price ({currency})
                        </Label>
                        <Input
                          id="pr-fixed"
                          type="number"
                          min="0"
                          step="0.01"
                          value={productFixedBatchPrice}
                          onChange={(e) => setProductFixedBatchPrice(e.target.value)}
                          className="mt-1 h-9 text-xs"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div>
                      <Label htmlFor="srv-mode" className="text-xs">Fee Mode</Label>
                      <select
                        id="srv-mode"
                        value={serviceFeeMode}
                        onChange={(e) =>
                          setServiceFeeMode(e.target.value as "PER_BATCH" | "PER_INPUT_KG")
                        }
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"
                      >
                        <option value="PER_INPUT_KG">Per input kg</option>
                        <option value="PER_BATCH">Per batch</option>
                      </select>
                    </div>
                    {serviceFeeMode === "PER_INPUT_KG" ? (
                      <div>
                        <Label htmlFor="srv-rate-kg" className="text-xs">
                          Fee ({currency}/input kg)
                        </Label>
                        <Input
                          id="srv-rate-kg"
                          type="number"
                          min="0"
                          step="0.01"
                          value={serviceFeePerKg}
                          onChange={(e) => setServiceFeePerKg(e.target.value)}
                          className="mt-1 h-9 text-xs"
                        />
                      </div>
                    ) : (
                      <div>
                        <Label htmlFor="srv-rate-batch" className="text-xs">
                          Flat Fee ({currency}/batch)
                        </Label>
                        <Input
                          id="srv-rate-batch"
                          type="number"
                          min="0"
                          step="0.01"
                          value={serviceFeePerBatch}
                          onChange={(e) => setServiceFeePerBatch(e.target.value)}
                          className="mt-1 h-9 text-xs"
                        />
                      </div>
                    )}
                  </>
                )}

                <div className="flex items-end">
                  <Button type="submit" size="sm">
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    Save Pricing
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Issue Sale / Service Invoice</CardTitle>
              <CardDescription className="text-xs">
                Enter quantity + unit price OR a fixed invoice amount. Issuing an invoice does not mark it paid.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleIssueInvoice} className="grid gap-3 sm:grid-cols-6">
                <div>
                  <Label htmlFor="inv-num" className="text-xs">Invoice #</Label>
                  <Input
                    id="inv-num"
                    value={invNumber}
                    onChange={(e) => setInvNumber(e.target.value)}
                    className="mt-1 h-9 text-xs font-mono"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="inv-buyer" className="text-xs">Buyer / Client</Label>
                  <Input
                    id="inv-buyer"
                    value={invBuyer}
                    onChange={(e) => setInvBuyer(e.target.value)}
                    className="mt-1 h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="inv-qty" className="text-xs">Qty (kg)</Label>
                  <Input
                    id="inv-qty"
                    type="number"
                    min="0"
                    step="0.01"
                    value={invQtyKg}
                    onChange={(e) => setInvQtyKg(e.target.value)}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="inv-unit" className="text-xs">Rate ({currency}/kg)</Label>
                  <Input
                    id="inv-unit"
                    type="number"
                    min="0"
                    step="0.01"
                    value={invUnitPrice}
                    onChange={(e) => setInvUnitPrice(e.target.value)}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="inv-fixed" className="text-xs">Or Fixed ({currency})</Label>
                  <Input
                    id="inv-fixed"
                    type="number"
                    min="0"
                    step="0.01"
                    value={invFixedAmount}
                    onChange={(e) => setInvFixedAmount(e.target.value)}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div className="flex items-end">
                  <Button type="submit" size="sm" className="w-full">
                    <FileText className="mr-1.5 h-3.5 w-3.5" />
                    Issue
                  </Button>
                </div>
              </form>

              {record.invoices.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Invoice #</TableHead>
                      <TableHead className="text-xs">Buyer</TableHead>
                      <TableHead className="text-xs">Kind</TableHead>
                      <TableHead className="text-xs text-right">Amount</TableHead>
                      <TableHead className="text-xs text-right">Linked Paid</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {record.invoices.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="text-xs font-mono font-semibold">
                          {inv.invoiceNumber}
                        </TableCell>
                        <TableCell className="text-xs">{inv.buyerName}</TableCell>
                        <TableCell className="text-xs">{inv.kind.replace("_", " ")}</TableCell>
                        <TableCell className="text-xs text-right font-mono">
                          {formatCurrency(computeInvoiceAmount(inv), inv.currency)}
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono text-emerald-700">
                          {formatCurrency(
                            computeInvoicePaidAmount(inv.id, record.payments),
                            inv.currency
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          <InvoiceStatusBadge status={inv.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <Card className="bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Record Payment</CardTitle>
              <CardDescription className="text-xs">
                Customer receipts reduce receivables. Supplier payments track cash paid for raw material without double-counting cost.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleRecordPayment} className="grid gap-3 sm:grid-cols-6">
                <div>
                  <Label htmlFor="pay-dir" className="text-xs">Direction</Label>
                  <select
                    id="pay-dir"
                    value={payDirection}
                    onChange={(e) =>
                      setPayDirection(
                        e.target.value as "CUSTOMER_RECEIPT" | "SUPPLIER_PAYMENT"
                      )
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"
                  >
                    <option value="CUSTOMER_RECEIPT">Customer Receipt</option>
                    <option value="SUPPLIER_PAYMENT">Supplier Payment</option>
                  </select>
                </div>

                {payDirection === "CUSTOMER_RECEIPT" && (
                  <div>
                    <Label htmlFor="pay-inv" className="text-xs">Linked Invoice</Label>
                    <select
                      id="pay-inv"
                      value={payInvoiceId}
                      onChange={(e) => setPayInvoiceId(e.target.value)}
                      className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"
                    >
                      <option value="">Unlinked / Batch-level</option>
                      {record.invoices.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.invoiceNumber}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <Label htmlFor="pay-party" className="text-xs">Party Name</Label>
                  <Input
                    id="pay-party"
                    value={payParty}
                    onChange={(e) => setPayParty(e.target.value)}
                    className="mt-1 h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="pay-amt" className="text-xs">Amount ({currency})</Label>
                  <Input
                    id="pay-amt"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="mt-1 h-9 text-xs"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="pay-method" className="text-xs">Method</Label>
                  <select
                    id="pay-method"
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"
                  >
                    <option value="CASH">Cash</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="MOBILE_WALLET">Mobile Wallet</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <Button type="submit" size="sm" className="w-full">
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Record
                  </Button>
                </div>
              </form>

              {record.payments.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Direction</TableHead>
                      <TableHead className="text-xs">Party</TableHead>
                      <TableHead className="text-xs">Method</TableHead>
                      <TableHead className="text-xs text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {record.payments.map((pay) => (
                      <TableRow key={pay.id}>
                        <TableCell className="text-xs">
                          {pay.direction === "CUSTOMER_RECEIPT"
                            ? "Customer Receipt"
                            : "Supplier Payment"}
                        </TableCell>
                        <TableCell className="text-xs">{pay.partyName}</TableCell>
                        <TableCell className="text-xs">{pay.method.replace("_", " ")}</TableCell>
                        <TableCell className="text-xs text-right font-mono font-semibold">
                          {formatCurrency(pay.amount, pay.currency)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evidence">
          <Card className="bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">
                Linked Alaichi Process &amp; Traceability Evidence
              </CardTitle>
              <CardDescription className="text-xs">
                Commercial records link by batch ID without duplicating sensor telemetry or passport data.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Link
                href={`/batches/${encodeURIComponent(record.batchId)}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Open Kiln Batch Workspace
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Link>
              <Link
                href={`/card/${encodeURIComponent(record.batchId)}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Open Digital Batch Passport
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
