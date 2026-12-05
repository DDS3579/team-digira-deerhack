"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, Save } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchBusinessSettings, updateBusinessSettings } from "@/lib/business/client";
import type { BusinessCurrency } from "@/types/business";

export default function BusinessSettingsPage() {
  const [businessName, setBusinessName] = useState("Alaichi Processing & Trade");
  const [baseCurrency, setBaseCurrency] = useState<BusinessCurrency>("NPR");
  const [defaultTargetMarginPercent, setDefaultTargetMarginPercent] = useState("20");
  const [inrRate, setInrRate] = useState("");
  const [usdRate, setUsdRate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    void fetchBusinessSettings()
      .then(({ settings }) => {
        setBusinessName(settings.businessName);
        setBaseCurrency(settings.baseCurrency);
        setDefaultTargetMarginPercent(String(settings.defaultTargetMarginPercent));
        setInrRate(settings.manualRatesToBase.INR ? String(settings.manualRatesToBase.INR) : "");
        setUsdRate(settings.manualRatesToBase.USD ? String(settings.manualRatesToBase.USD) : "");
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load settings.");
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);

    const margin = Number(defaultTargetMarginPercent);
    if (!Number.isFinite(margin) || margin <= 0 || margin >= 100) {
      setError("Default target margin must be greater than 0% and less than 100%.");
      return;
    }

    const parsedInr = inrRate.trim() ? Number(inrRate) : undefined;
    const parsedUsd = usdRate.trim() ? Number(usdRate) : undefined;
    if (
      (parsedInr !== undefined && (!Number.isFinite(parsedInr) || parsedInr <= 0)) ||
      (parsedUsd !== undefined && (!Number.isFinite(parsedUsd) || parsedUsd <= 0))
    ) {
      setError("Manual exchange rates must be positive numbers.");
      return;
    }

    setSaving(true);
    try {
      await updateBusinessSettings({
        businessName: businessName.trim(),
        baseCurrency,
        defaultTargetMarginPercent: margin,
        manualRatesToBase: {
          [baseCurrency]: 1,
          ...(parsedInr ? { INR: parsedInr } : {}),
          ...(parsedUsd ? { USD: parsedUsd } : {}),
        },
      });
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-slate-500">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Loading business settings...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Business Settings</h1>
        <p className="text-xs text-slate-500">
          Configure business identity, base currency, and optional manually entered FX rates.
        </p>
      </div>

      {error && (
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      {savedNotice && (
        <Alert className="border-emerald-300 bg-emerald-50 text-emerald-900">
          <CheckCircle2 className="h-4 w-4" />
          <AlertTitle className="text-xs font-semibold">Saved</AlertTitle>
          <AlertDescription className="text-xs">
            Business settings updated in <code>frontend/data/business/store.json</code>.
          </AlertDescription>
        </Alert>
      )}

      <Card className="bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">General &amp; Currency</CardTitle>
          <CardDescription className="text-xs">
            No live exchange-rate API is used. Any non-base currency rate is manual only.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label htmlFor="set-name" className="text-xs">Business / Cooperative Name</Label>
              <Input
                id="set-name"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="mt-1 h-9 text-xs"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="set-currency" className="text-xs">Base Currency</Label>
                <select
                  id="set-currency"
                  value={baseCurrency}
                  onChange={(e) => setBaseCurrency(e.target.value as BusinessCurrency)}
                  className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="NPR">NPR (Nepalese Rupee)</option>
                  <option value="INR">INR (Indian Rupee)</option>
                  <option value="USD">USD (US Dollar)</option>
                </select>
              </div>
              <div>
                <Label htmlFor="set-margin" className="text-xs">Default Target Margin (%)</Label>
                <Input
                  id="set-margin"
                  type="number"
                  min="0.1"
                  max="99.9"
                  step="0.1"
                  value={defaultTargetMarginPercent}
                  onChange={(e) => setDefaultTargetMarginPercent(e.target.value)}
                  className="mt-1 h-9 text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="set-inr" className="text-xs">
                  Manual INR → {baseCurrency} Rate (optional)
                </Label>
                <Input
                  id="set-inr"
                  type="number"
                  min="0"
                  step="0.0001"
                  value={inrRate}
                  onChange={(e) => setInrRate(e.target.value)}
                  placeholder="e.g. 1.60"
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <Label htmlFor="set-usd" className="text-xs">
                  Manual USD → {baseCurrency} Rate (optional)
                </Label>
                <Input
                  id="set-usd"
                  type="number"
                  min="0"
                  step="0.0001"
                  value={usdRate}
                  onChange={(e) => setUsdRate(e.target.value)}
                  placeholder="e.g. 135.00"
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={saving}>
                <Save className="mr-1.5 h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
