"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { anchorFormSchema, weightFormSchema } from "@/lib/client/api";
import type { AnchorEntryInput, WeightEntry, WeightEntryInput } from "@/lib/contracts";

interface BatchInputsCardProps {
  batchId: string;
  weights: readonly WeightEntry[];
  onAddWeight: (input: WeightEntryInput) => Promise<void>;
  onSetAnchor: (input: AnchorEntryInput) => Promise<void>;
}

export function BatchInputsCard({
  batchId,
  weights,
  onAddWeight,
  onSetAnchor,
}: BatchInputsCardProps) {
  const [weightGrams, setWeightGrams] = useState("");
  const [demoInput, setDemoInput] = useState(true);
  const [weightError, setWeightError] = useState<string | null>(null);
  const [weightBusy, setWeightBusy] = useState(false);

  const [anchorGrams, setAnchorGrams] = useState("");
  const [anchorPercent, setAnchorPercent] = useState("");
  const [anchorError, setAnchorError] = useState<string | null>(null);
  const [anchorBusy, setAnchorBusy] = useState(false);

  async function handleWeightSubmit(e: React.FormEvent) {
    e.preventDefault();
    setWeightError(null);

    const parsed = weightFormSchema.safeParse({
      grams: Number(weightGrams),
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
        demoInput: parsed.data.demoInput,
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
      moisture: moistureFraction,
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
        moisture: parsed.data.moisture,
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
          <CardTitle className="text-base font-semibold text-slate-900">
            Record Batch Weight
          </CardTitle>
          <CardDescription className="text-xs">
            First recorded weight sets the starting weight for measured weight-remaining %.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleWeightSubmit} className="space-y-3">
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
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={demoInput}
                onChange={(e) => setDemoInput(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              <span>Mark as DEMO INPUT (manual demonstration entry)</span>
            </label>
            {weightError && (
              <p className="text-xs text-red-600">{weightError}</p>
            )}
            <Button type="submit" disabled={weightBusy} className="w-full sm:w-auto">
              {weightBusy ? "Saving..." : "Save Weight"}
            </Button>
          </form>

          {weights.length > 0 && (
            <div className="space-y-1.5 border-t pt-3">
              <div className="text-xs font-medium text-slate-600">
                Recent Weight Entries
              </div>
              <ul className="space-y-1 text-xs">
                {[...weights].reverse().slice(0, 4).map((w, idx) => (
                  <li key={`${w.ts}-${idx}`} className="flex items-center justify-between">
                    <span className="font-medium text-slate-800">
                      {w.grams.toFixed(1)} g
                    </span>
                    <div className="flex items-center gap-2">
                      {w.demoInput && (
                        <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900 text-[10px]">
                          DEMO INPUT
                        </Badge>
                      )}
                      <span className="text-slate-500">
                        {new Date(w.ts).toLocaleTimeString()}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Optional Handheld Moisture-Meter Anchor */}
      <Card className="bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-slate-900">
            Handheld Moisture-Meter Anchor (Optional)
          </CardTitle>
          <CardDescription className="text-xs">
            Enter a handheld meter reading (%) and sample weight to anchor dry mass. Converted to a 0–1 fraction for the API.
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
                  placeholder="e.g. 1000"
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
                  placeholder="e.g. 80"
                  value={anchorPercent}
                  onChange={(e) => setAnchorPercent(e.target.value)}
                  required
                />
              </div>
            </div>
            {anchorError && (
              <p className="text-xs text-red-600">{anchorError}</p>
            )}
            <Button
              type="submit"
              variant="secondary"
              disabled={anchorBusy}
              className="w-full sm:w-auto"
            >
              {anchorBusy ? "Saving..." : "Set Moisture Anchor"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
