"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { anchorFormSchema, weightFormSchema } from "@/lib/client/api";
import type { MoistureAnchorInput, WeightRecordInput } from "@/lib/contracts/index";

interface BatchInputsCardProps {
  batchId: string;
  weights: ReadonlyArray<{ ts: number; grams: number; sampleId?: string; demoInput: boolean }>;
  onAddWeight: (input: WeightRecordInput) => Promise<void>;
  onSetAnchor: (input: MoistureAnchorInput) => Promise<void>;
}

export function BatchInputsCard({
  batchId,
  weights,
  onAddWeight,
  onSetAnchor,
}: BatchInputsCardProps) {
  const [weightGrams, setWeightGrams] = useState("");
  const [weightSampleId, setWeightSampleId] = useState("SAMPLE-1");
  const [demoInput, setDemoInput] = useState(true);
  const [weightError, setWeightError] = useState<string | null>(null);
  const [weightBusy, setWeightBusy] = useState(false);

  const [anchorGrams, setAnchorGrams] = useState("");
  const [anchorPercent, setAnchorPercent] = useState("");
  const [anchorSampleId, setAnchorSampleId] = useState("SAMPLE-1");
  const [meterLabel, setMeterLabel] = useState("");
  const [anchorError, setAnchorError] = useState<string | null>(null);
  const [anchorBusy, setAnchorBusy] = useState(false);

  async function handleWeightSubmit(e: React.FormEvent) {
    e.preventDefault();
    setWeightError(null);

    const parsed = weightFormSchema.safeParse({
      grams: Number(weightGrams),
      sampleId: weightSampleId,
      demoInput,
    });
    if (!parsed.success) {
      setWeightError(parsed.error.issues[0]?.message ?? "Invalid weight.");
      return;
    }

    setWeightBusy(true);
    try {
      await onAddWeight({
        batchId,
        grams: parsed.data.grams,
        sampleId: parsed.data.sampleId,
        demoInput: parsed.data.demoInput,
        source: "manual_entry",
      });
      setWeightGrams("");
    } catch (err) {
      setWeightError(err instanceof Error ? err.message : "Failed to save weight.");
    } finally {
      setWeightBusy(false);
    }
  }

  async function handleAnchorSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAnchorError(null);

    const rawPercent = Number(anchorPercent);
    const moistureFraction = rawPercent / 100;

    const parsed = anchorFormSchema.safeParse({
      grams: Number(anchorGrams),
      sampleId: anchorSampleId,
      moistureFraction,
      meterLabel: meterLabel || undefined,
    });
    if (!parsed.success) {
      setAnchorError(parsed.error.issues[0]?.message ?? "Invalid anchor values.");
      return;
    }

    setAnchorBusy(true);
    try {
      await onSetAnchor({
        batchId,
        grams: parsed.data.grams,
        sampleId: parsed.data.sampleId,
        moistureFraction: parsed.data.moistureFraction,
        meterLabel: parsed.data.meterLabel,
      });
      setAnchorGrams("");
      setAnchorPercent("");
    } catch (err) {
      setAnchorError(err instanceof Error ? err.message : "Failed to save anchor.");
    } finally {
      setAnchorBusy(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Weight Entry */}
      <Card className="bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold text-slate-900">
              Record Batch / Sample Weight
            </CardTitle>
            <Badge variant="outline" className="text-[10px]">
              MANUAL ENTRY
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Weights with the same Sample ID are comparable for weight-remaining % and moisture mass-balance.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleWeightSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="weight-grams">Scale Weight (grams)</Label>
                <Input
                  id="weight-grams"
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="e.g. 1000"
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="weight-sample-id">Sample ID</Label>
                <Input
                  id="weight-sample-id"
                  type="text"
                  placeholder="SAMPLE-1"
                  value={weightSampleId}
                  onChange={(e) => setWeightSampleId(e.target.value)}
                  required
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={demoInput}
                onChange={(e) => setDemoInput(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              <span>Mark as DEMO INPUT (for bench demonstration)</span>
            </label>

            {weightError && (
              <p className="text-xs font-medium text-red-600">{weightError}</p>
            )}

            <Button type="submit" disabled={weightBusy} className="w-full sm:w-auto">
              {weightBusy ? "Saving…" : "Record Weight"}
            </Button>
          </form>

          {weights.length > 0 && (
            <div className="space-y-1.5 border-t pt-3">
              <p className="text-xs font-medium text-slate-600">Recent Weights</p>
              <div className="space-y-1 max-h-32 overflow-y-auto text-xs">
                {[...weights].reverse().map((w, idx) => (
                  <div
                    key={`${w.ts}-${idx}`}
                    className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5"
                  >
                    <span className="font-mono font-medium text-slate-900">
                      {w.grams.toFixed(1)} g{" "}
                      <span className="text-slate-500 font-normal">
                        ({w.sampleId ?? "SAMPLE-1"})
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      {w.demoInput && (
                        <Badge variant="outline" className="text-[10px] border-amber-300 bg-amber-50 text-amber-800">
                          DEMO INPUT
                        </Badge>
                      )}
                      <span className="text-slate-500">
                        {new Date(w.ts).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Handheld Moisture-Meter Anchor */}
      <Card className="bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold text-slate-900">
              Handheld Moisture-Meter Anchor
            </CardTitle>
            <Badge variant="outline" className="text-[10px]">
              MEASURED METER
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Enter moisture as a percentage (0–99%); converted to a 0–1 fraction at submission.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAnchorSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="anchor-grams">Sample Weight (grams)</Label>
                <Input
                  id="anchor-grams"
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="e.g. 500"
                  value={anchorGrams}
                  onChange={(e) => setAnchorGrams(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="anchor-percent">Meter Moisture (%)</Label>
                <Input
                  id="anchor-percent"
                  type="number"
                  step="0.1"
                  min="0"
                  max="99.9"
                  placeholder="e.g. 42.5"
                  value={anchorPercent}
                  onChange={(e) => setAnchorPercent(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="anchor-sample-id">Sample ID</Label>
                <Input
                  id="anchor-sample-id"
                  type="text"
                  placeholder="SAMPLE-1"
                  value={anchorSampleId}
                  onChange={(e) => setAnchorSampleId(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="anchor-meter">Meter Label (optional)</Label>
                <Input
                  id="anchor-meter"
                  type="text"
                  placeholder="e.g. Pin meter #2"
                  value={meterLabel}
                  onChange={(e) => setMeterLabel(e.target.value)}
                />
              </div>
            </div>

            {anchorError && (
              <p className="text-xs font-medium text-red-600">{anchorError}</p>
            )}

            <Button type="submit" variant="secondary" disabled={anchorBusy} className="w-full sm:w-auto">
              {anchorBusy ? "Saving…" : "Set Moisture Anchor"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
