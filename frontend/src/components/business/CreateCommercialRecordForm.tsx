"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Plus, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createBusinessRecord,
  fetchAvailableCoreBatches,
  type CoreBatchOption,
} from "@/lib/business/client";
import type { BusinessCurrency, CommercialModel } from "@/types/business";

interface Props {
  baseCurrency: BusinessCurrency;
  onCreated: (batchId: string) => void;
  onCancel?: () => void;
}

export function CreateCommercialRecordForm({ baseCurrency, onCreated, onCancel }: Props) {
  const [coreBatches, setCoreBatches] = useState<CoreBatchOption[]>([]);
  const [batchId, setBatchId] = useState("");
  const [batchLabel, setBatchLabel] = useState("");
  const [model, setModel] = useState<CommercialModel>("OWN_AND_SELL");
  const [rawInputKg, setRawInputKg] = useState("100");
  const [driedOutputKg, setDriedOutputKg] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [rawPurchasePricePerKg, setRawPurchasePricePerKg] = useState("");
  const [serviceFeeMode, setServiceFeeMode] = useState<"PER_BATCH" | "PER_INPUT_KG">("PER_INPUT_KG");
  const [serviceFeeValue, setServiceFeeValue] = useState("");
  const [isDemo, setIsDemo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchAvailableCoreBatches().then(setCoreBatches);
  }, []);

  const selectedCoreBatch = coreBatches.find((b) => b.id === batchId.trim());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedRawKg = Number(rawInputKg);
    if (!batchId.trim()) {
      setError("Batch ID is required.");
      return;
    }
    if (!Number.isFinite(parsedRawKg) || parsedRawKg < 0) {
      setError("Raw input kg must be a valid non-negative number.");
      return;
    }

    const parsedDriedKg = driedOutputKg.trim() ? Number(driedOutputKg) : null;
    if (parsedDriedKg !== null && (!Number.isFinite(parsedDriedKg) || parsedDriedKg < 0)) {
      setError("Dried output kg must be a valid non-negative number.");
      return;
    }

    const parsedPurchaseRate =
      model === "OWN_AND_SELL" && rawPurchasePricePerKg.trim()
        ? Number(rawPurchasePricePerKg)
        : null;
    if (
      parsedPurchaseRate !== null &&
      (!Number.isFinite(parsedPurchaseRate) || parsedPurchaseRate < 0)
    ) {
      setError("Purchase price per kg must be a valid non-negative number.");
      return;
    }

    const parsedServiceFee =
      model === "DRYING_SERVICE" && serviceFeeValue.trim() ? Number(serviceFeeValue) : null;
    if (
      parsedServiceFee !== null &&
      (!Number.isFinite(parsedServiceFee) || parsedServiceFee < 0)
    ) {
      setError("Service fee must be a valid non-negative number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createBusinessRecord({
        batchId: batchId.trim(),
        batchLabel: batchLabel.trim() || batchId.trim(),
        model,
        status: "IN_PROGRESS",
        currency: baseCurrency,
        rawInputKg: parsedRawKg,
        driedOutputKg: parsedDriedKg,
        supplierName: model === "OWN_AND_SELL" ? supplierName.trim() || null : null,
        customerName: customerName.trim() || null,
        rawPurchasePricePerKg: parsedPurchaseRate,
        serviceFeeMode: model === "DRYING_SERVICE" ? serviceFeeMode : null,
        serviceFeePerBatch:
          model === "DRYING_SERVICE" && serviceFeeMode === "PER_BATCH" ? parsedServiceFee : null,
        serviceFeePerKg:
          model === "DRYING_SERVICE" && serviceFeeMode === "PER_INPUT_KG" ? parsedServiceFee : null,
        isDemo: isDemo || selectedCoreBatch?.source === "sim",
      });
      onCreated(res.record.batchId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create commercial record.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="border-emerald-200 bg-white">
      <CardHeader className="flex flex-row items-start justify-between pb-3">
        <div>
          <CardTitle className="text-base">New Commercial Batch Record</CardTitle>
          <CardDescription className="text-xs">
            Link to an existing Alaichi kiln batch ID or enter a manual batch reference.
          </CardDescription>
        </div>
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} aria-label="Close form">
            <X className="h-4 w-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert className="border-red-300 bg-red-50 text-red-900">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="biz-batch-id" className="text-xs">
                Alaichi Batch ID *
              </Label>
              <Input
                id="biz-batch-id"
                list="core-batches-list"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                placeholder="e.g. BATCH-2026-01"
                className="mt-1 h-9 text-xs font-mono"
                required
              />
              {coreBatches.length > 0 && (
                <datalist id="core-batches-list">
                  {coreBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} ({b.source === "sim" ? "DEMO" : "LIVE"})
                    </option>
                  ))}
                </datalist>
              )}
              <p className="mt-1 text-[11px] text-slate-500">
                {selectedCoreBatch
                  ? `Matched ${selectedCoreBatch.source === "sim" ? "SIMULATION" : "LIVE"} sensor batch.`
                  : "Unmatched IDs are saved as MANUAL LINKED (unverified against sensor store)."}
              </p>
            </div>

            <div>
              <Label htmlFor="biz-batch-label" className="text-xs">
                Short Label / Lot Name
              </Label>
              <Input
                id="biz-batch-label"
                value={batchLabel}
                onChange={(e) => setBatchLabel(e.target.value)}
                placeholder="e.g. Ilam Ward-4 Lot A"
                className="mt-1 h-9 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Commercial Model *</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setModel("OWN_AND_SELL")}
                className={`rounded-md border p-3 text-left text-xs transition-colors ${
                  model === "OWN_AND_SELL"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-950"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <div className="font-semibold">OWN_AND_SELL</div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  You buy raw cardamom, cure it, and sell the dried product.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setModel("DRYING_SERVICE")}
                className={`rounded-md border p-3 text-left text-xs transition-colors ${
                  model === "DRYING_SERVICE"
                    ? "border-sky-600 bg-sky-50 text-sky-950"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <div className="font-semibold">DRYING_SERVICE</div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  Farmer/co-op owns the crop; you charge a drying service fee only.
                </div>
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="biz-raw-kg" className="text-xs">
                Raw Input Weight (kg) *
              </Label>
              <Input
                id="biz-raw-kg"
                type="number"
                step="0.01"
                min="0"
                value={rawInputKg}
                onChange={(e) => setRawInputKg(e.target.value)}
                className="mt-1 h-9 text-xs"
                required
              />
            </div>

            <div>
              <Label htmlFor="biz-dried-kg" className="text-xs">
                Dried Output Weight (kg)
              </Label>
              <Input
                id="biz-dried-kg"
                type="number"
                step="0.01"
                min="0"
                value={driedOutputKg}
                onChange={(e) => setDriedOutputKg(e.target.value)}
                placeholder="Enter when weighed"
                className="mt-1 h-9 text-xs"
              />
            </div>

            {model === "OWN_AND_SELL" ? (
              <div>
                <Label htmlFor="biz-buy-rate" className="text-xs">
                  Raw Purchase Price ({baseCurrency}/kg)
                </Label>
                <Input
                  id="biz-buy-rate"
                  type="number"
                  step="0.01"
                  min="0"
                  value={rawPurchasePricePerKg}
                  onChange={(e) => setRawPurchasePricePerKg(e.target.value)}
                  placeholder="e.g. 800"
                  className="mt-1 h-9 text-xs"
                />
              </div>
            ) : (
              <div>
                <Label htmlFor="biz-service-fee" className="text-xs">
                  Service Fee ({baseCurrency} / {serviceFeeMode === "PER_BATCH" ? "batch" : "input kg"})
                </Label>
                <div className="mt-1 flex gap-1.5">
                  <select
                    aria-label="Service fee mode"
                    value={serviceFeeMode}
                    onChange={(e) =>
                      setServiceFeeMode(e.target.value as "PER_BATCH" | "PER_INPUT_KG")
                    }
                    className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs"
                  >
                    <option value="PER_INPUT_KG">Per kg</option>
                    <option value="PER_BATCH">Per batch</option>
                  </select>
                  <Input
                    id="biz-service-fee"
                    type="number"
                    step="0.01"
                    min="0"
                    value={serviceFeeValue}
                    onChange={(e) => setServiceFeeValue(e.target.value)}
                    placeholder="e.g. 120"
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {model === "OWN_AND_SELL" && (
              <div>
                <Label htmlFor="biz-supplier" className="text-xs">
                  Supplier / Farmer Group
                </Label>
                <Input
                  id="biz-supplier"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 h-9 text-xs"
                />
              </div>
            )}
            <div>
              <Label htmlFor="biz-customer" className="text-xs">
                {model === "OWN_AND_SELL" ? "Buyer / Customer" : "Crop Owner / Client"}
              </Label>
              <Input
                id="biz-customer"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Optional"
                className="mt-1 h-9 text-xs"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={isDemo}
              onChange={(e) => setIsDemo(e.target.checked)}
              className="rounded border-slate-300"
            />
            Mark this record as DEMO / training data (excluded from LIVE overview totals)
          </label>

          <div className="flex justify-end gap-2">
            {onCancel && (
              <Button type="button" variant="outline" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" size="sm" disabled={submitting}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              {submitting ? "Saving..." : "Create Commercial Record"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
