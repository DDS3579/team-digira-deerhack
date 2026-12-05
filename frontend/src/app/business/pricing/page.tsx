"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Calculator, Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { computeSuggestedPrice, formatCurrency, roundMoney } from "@/lib/business/calculations";
import type { BusinessCurrency } from "@/types/business";

export default function BusinessPricingPage() {
  const [currency, setCurrency] = useState<BusinessCurrency>("NPR");
  const [rawInputKg, setRawInputKg] = useState("100");
  const [rawPurchaseRate, setRawPurchaseRate] = useState("800");
  const [processingCost, setProcessingCost] = useState("6000");
  const [packagingCost, setPackagingCost] = useState("4000");
  const [expectedOutputKg, setExpectedOutputKg] = useState("20");
  const [targetMarginPercent, setTargetMarginPercent] = useState("20");
  const [fixedBatchPrice, setFixedBatchPrice] = useState("105000");
  const [serviceFeePerInputKg, setServiceFeePerInputKg] = useState("120");
  const [serviceFeePerBatch, setServiceFeePerBatch] = useState("12000");

  const calculation = useMemo(() => {
    return computeSuggestedPrice({
      rawInputKg: Number(rawInputKg),
      rawPurchaseRatePerKg: Number(rawPurchaseRate),
      processingCostPerBatch: Number(processingCost),
      packagingTransportTestingCost: Number(packagingCost),
      expectedSaleableOutputKg: Number(expectedOutputKg),
      targetMarginPercent: Number(targetMarginPercent),
    });
  }, [
    rawInputKg,
    rawPurchaseRate,
    processingCost,
    packagingCost,
    expectedOutputKg,
    targetMarginPercent,
  ]);

  const fixedBatchCompare = useMemo(() => {
    if (!calculation.ok) return null;
    const price = Number(fixedBatchPrice);
    if (!Number.isFinite(price) || price <= 0) return null;
    const profit = roundMoney(price - calculation.result.totalCost);
    const margin = roundMoney((profit / price) * 100);
    return { price, profit, margin };
  }, [calculation, fixedBatchPrice]);

  const serviceRevenueFromKg = useMemo(() => {
    const raw = Number(rawInputKg);
    const rate = Number(serviceFeePerInputKg);
    if (!Number.isFinite(raw) || !Number.isFinite(rate) || raw < 0 || rate < 0) return null;
    return roundMoney(raw * rate);
  }, [rawInputKg, serviceFeePerInputKg]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Pricing Calculator
            </h1>
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
              ESTIMATE · CALCULATED FROM YOUR INPUTS
            </Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Not a live market-price feed. Enter your own procurement, processing, and yield assumptions.
          </p>
        </div>

        <select
          aria-label="Calculator currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value as BusinessCurrency)}
          className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium"
        >
          <option value="NPR">NPR</option>
          <option value="INR">INR</option>
          <option value="USD">USD</option>
        </select>
      </div>

      <Alert className="border-slate-300 bg-white">
        <Info className="h-4 w-4 text-slate-600" />
        <AlertTitle className="text-xs font-semibold">Gross Margin vs. Markup</AlertTitle>
        <AlertDescription className="text-xs text-slate-600">
          This calculator uses <code>Suggested price = unit cost / (1 - target gross margin)</code>.
          Margin is profit as a share of selling price, not markup on cost. Target margin must be strictly between 0% and 100%.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">OWN_AND_SELL Cost &amp; Margin Inputs</CardTitle>
            <CardDescription className="text-xs">
              Adjust assumptions to see unit cost per dried kg and suggested selling price.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="calc-raw-kg" className="text-xs">Raw Input (kg)</Label>
              <Input
                id="calc-raw-kg"
                type="number"
                min="0"
                step="0.01"
                value={rawInputKg}
                onChange={(e) => setRawInputKg(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>
            <div>
              <Label htmlFor="calc-buy-rate" className="text-xs">
                Raw Purchase Rate ({currency}/kg)
              </Label>
              <Input
                id="calc-buy-rate"
                type="number"
                min="0"
                step="0.01"
                value={rawPurchaseRate}
                onChange={(e) => setRawPurchaseRate(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>
            <div>
              <Label htmlFor="calc-proc-cost" className="text-xs">
                Processing Cost / Batch ({currency})
              </Label>
              <Input
                id="calc-proc-cost"
                type="number"
                min="0"
                step="0.01"
                value={processingCost}
                onChange={(e) => setProcessingCost(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>
            <div>
              <Label htmlFor="calc-pack-cost" className="text-xs">
                Packaging, Transport &amp; Testing ({currency})
              </Label>
              <Input
                id="calc-pack-cost"
                type="number"
                min="0"
                step="0.01"
                value={packagingCost}
                onChange={(e) => setPackagingCost(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>
            <div>
              <Label htmlFor="calc-out-kg" className="text-xs">
                Expected Saleable Dried Output (kg)
              </Label>
              <Input
                id="calc-out-kg"
                type="number"
                min="0"
                step="0.01"
                value={expectedOutputKg}
                onChange={(e) => setExpectedOutputKg(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>
            <div>
              <Label htmlFor="calc-margin" className="text-xs">
                Target Gross Margin (%)
              </Label>
              <Input
                id="calc-margin"
                type="number"
                min="0.01"
                max="99.99"
                step="0.1"
                value={targetMarginPercent}
                onChange={(e) => setTargetMarginPercent(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Calculator className="h-4 w-4 text-emerald-700" />
              Calculated Selling Price (Estimate)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!calculation.ok ? (
              <Alert className="border-red-300 bg-red-50 text-red-900">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">{calculation.error}</AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                  <div className="text-xs font-medium text-emerald-900">
                    Suggested Selling Price per kg (Dried)
                  </div>
                  <div className="mt-1 text-3xl font-bold text-emerald-800">
                    {formatCurrency(calculation.result.suggestedSellingPricePerKg, currency)}
                  </div>
                  <div className="mt-1 text-xs text-emerald-700">
                    Est. profit per kg: {formatCurrency(calculation.result.estimatedProfitPerKg, currency)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="text-slate-500">Raw Material Cost</div>
                    <div className="mt-1 font-mono font-semibold">
                      {formatCurrency(calculation.result.rawMaterialCost, currency)}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="text-slate-500">Total Estimated Cost</div>
                    <div className="mt-1 font-mono font-semibold">
                      {formatCurrency(calculation.result.totalCost, currency)}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="text-slate-500">Unit Cost / kg Dried</div>
                    <div className="mt-1 font-mono font-semibold">
                      {formatCurrency(calculation.result.unitCostPerKg, currency)}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="text-slate-500">Est. Batch Revenue</div>
                    <div className="mt-1 font-mono font-semibold">
                      {formatCurrency(calculation.result.estimatedBatchRevenue, currency)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Fixed Batch Price Check</CardTitle>
            <CardDescription className="text-xs">
              Compare a flat batch sale offer against your estimated batch cost.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="calc-fixed-batch" className="text-xs">
                Fixed Batch Price ({currency})
              </Label>
              <Input
                id="calc-fixed-batch"
                type="number"
                min="0"
                step="0.01"
                value={fixedBatchPrice}
                onChange={(e) => setFixedBatchPrice(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>
            {fixedBatchCompare && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
                <div>
                  Estimated contribution:{" "}
                  <span
                    className={`font-mono font-semibold ${
                      fixedBatchCompare.profit < 0 ? "text-red-600" : "text-emerald-700"
                    }`}
                  >
                    {formatCurrency(fixedBatchCompare.profit, currency)}
                  </span>
                </div>
                <div className="mt-1 text-slate-600">
                  Implied gross margin:{" "}
                  <span className="font-mono font-semibold">{fixedBatchCompare.margin}%</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">DRYING_SERVICE Fee Reference</CardTitle>
            <CardDescription className="text-xs">
              Calculate drying-service revenue without including customer crop value.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="calc-srv-kg" className="text-xs">
                Fee per Input kg ({currency}/kg)
              </Label>
              <Input
                id="calc-srv-kg"
                type="number"
                min="0"
                step="0.01"
                value={serviceFeePerInputKg}
                onChange={(e) => setServiceFeePerInputKg(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
              <p className="mt-1 text-xs text-slate-600">
                For {rawInputKg || 0} kg:{" "}
                <span className="font-mono font-semibold">
                  {serviceRevenueFromKg !== null
                    ? formatCurrency(serviceRevenueFromKg, currency)
                    : "—"}
                </span>
              </p>
            </div>
            <div>
              <Label htmlFor="calc-srv-batch" className="text-xs">
                Flat Fee per Batch ({currency})
              </Label>
              <Input
                id="calc-srv-batch"
                type="number"
                min="0"
                step="0.01"
                value={serviceFeePerBatch}
                onChange={(e) => setServiceFeePerBatch(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
              <p className="mt-1 text-xs text-slate-600">
                Batch fee:{" "}
                <span className="font-mono font-semibold">
                  {Number.isFinite(Number(serviceFeePerBatch))
                    ? formatCurrency(Number(serviceFeePerBatch), currency)
                    : "—"}
                </span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
