"use client";

import { useState } from "react";
import { AlertCircle, Droplet, Scale } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";
import type { WeightEntry } from "@/lib/contracts";
import type {
  MoistureAnchorInput,
  WeightRecordInput,
} from "@/lib/contracts/index";

interface BatchInputsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "weight" | "anchor";
  batchId: string;
  isSim: boolean;
  weights: readonly WeightEntry[];
  onSubmitWeight: (input: WeightRecordInput) => Promise<void>;
  onSubmitAnchor: (input: MoistureAnchorInput) => Promise<void>;
}

export function BatchInputsSheet({
  open,
  onOpenChange,
  defaultTab = "weight",
  batchId,
  isSim,
  weights,
  onSubmitWeight,
  onSubmitAnchor,
}: BatchInputsSheetProps) {
  const isMobile = useIsMobile();

  // Weight form state
  const [weightGrams, setWeightGrams] = useState("");
  const [sampleId, setSampleId] = useState("SAMPLE-1");
  const [isDemoWeight, setIsDemoWeight] = useState(isSim);
  const [weightFieldError, setWeightFieldError] = useState<string | null>(null);
  const [weightSubmitting, setWeightSubmitting] = useState(false);

  // Anchor form state
  const [anchorGrams, setAnchorGrams] = useState("");
  const [anchorPct, setAnchorPct] = useState("");
  const [anchorSampleId, setAnchorSampleId] = useState("SAMPLE-1");
  const [meterLabel, setMeterLabel] = useState("Handheld Meter");
  const [anchorFieldError, setAnchorFieldError] = useState<string | null>(null);
  const [anchorSubmitting, setAnchorSubmitting] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleWeightSubmit(e: React.FormEvent) {
    e.preventDefault();
    setWeightFieldError(null);
    setSubmitError(null);

    const parsed = Number(weightGrams);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setWeightFieldError("Enter a positive weight in grams.");
      return;
    }

    setWeightSubmitting(true);
    try {
      await onSubmitWeight({
        batchId,
        grams: parsed,
        sampleId: sampleId.trim() || "SAMPLE-1",
        source: "manual_entry",
        demoInput: isDemoWeight || isSim,
      });
      setWeightGrams("");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to save weight entry.",
      );
    } finally {
      setWeightSubmitting(false);
    }
  }

  async function handleAnchorSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAnchorFieldError(null);
    setSubmitError(null);

    const parsedPct = Number(anchorPct);
    const parsedGrams = Number(anchorGrams || (weights[weights.length - 1]?.grams ?? 0));
    if (!Number.isFinite(parsedPct) || parsedPct < 1 || parsedPct > 95) {
      setAnchorFieldError("Enter a moisture percentage between 1 and 95.");
      return;
    }
    if (!Number.isFinite(parsedGrams) || parsedGrams <= 0) {
      setAnchorFieldError("Enter the sample weight in grams (> 0).");
      return;
    }

    setAnchorSubmitting(true);
    try {
      await onSubmitAnchor({
        batchId,
        grams: parsedGrams,
        moistureFraction: parsedPct / 100,
        sampleId: anchorSampleId.trim() || "SAMPLE-1",
        meterLabel: meterLabel.trim() || undefined,
      });
      setAnchorPct("");
      setAnchorGrams("");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to save moisture anchor.",
      );
    } finally {
      setAnchorSubmitting(false);
    }
  }

  const orderedWeights = [...weights].sort((a, b) => b.ts - a.ts);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={isMobile ? "max-h-[88vh] overflow-y-auto rounded-t-2xl" : "w-full overflow-y-auto sm:max-w-md"}
      >
        <SheetHeader>
          <SheetTitle>Log batch measurements</SheetTitle>
          <SheetDescription>
            Record scale weights or handheld moisture meter anchors for{" "}
            <span className="font-mono font-medium text-foreground">{batchId}</span>.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-4 px-4 pb-6">
          {submitError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue={defaultTab} key={`${open}-${defaultTab}`}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="weight">
                <Scale className="size-3.5" />
                Weight
              </TabsTrigger>
              <TabsTrigger value="anchor">
                <Droplet className="size-3.5" />
                Moisture anchor
              </TabsTrigger>
            </TabsList>

            <TabsContent value="weight" className="mt-4 space-y-6">
              <form onSubmit={handleWeightSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="sheet-weight-grams">Measured weight</Label>
                  <InputGroup>
                    <InputGroupInput
                      id="sheet-weight-grams"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={weightGrams}
                      onChange={(e) => {
                        setWeightGrams(e.target.value);
                        setWeightFieldError(null);
                      }}
                      placeholder="e.g. 850.0"
                      aria-invalid={Boolean(weightFieldError)}
                      className="h-10 md:h-9"
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>g</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {weightFieldError && (
                    <p className="text-xs text-status-danger-foreground">
                      {weightFieldError}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sheet-weight-sample">Sample ID</Label>
                  <InputGroup>
                    <InputGroupInput
                      id="sheet-weight-sample"
                      value={sampleId}
                      onChange={(e) => setSampleId(e.target.value)}
                      placeholder="SAMPLE-1"
                      className="h-10 font-mono md:h-9"
                    />
                  </InputGroup>
                </div>

                <div className="flex items-center gap-2.5">
                  <Checkbox
                    id="sheet-demo-weight"
                    checked={isDemoWeight || isSim}
                    disabled={isSim}
                    onCheckedChange={(checked) =>
                      setIsDemoWeight(Boolean(checked))
                    }
                  />
                  <Label
                    htmlFor="sheet-demo-weight"
                    className="text-sm font-normal text-muted-foreground"
                  >
                    Mark as demo input
                  </Label>
                </div>

                <Button
                  type="submit"
                  className="h-10 w-full md:h-9"
                  disabled={weightSubmitting}
                >
                  {weightSubmitting ? "Saving..." : "Save weight"}
                </Button>
              </form>

              <div className="space-y-2 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">Recent weights</h3>
                  <Badge variant="neutral" className="tabular-nums">
                    {orderedWeights.length}
                  </Badge>
                </div>

                {orderedWeights.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No weights logged for this batch yet.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sample</TableHead>
                        <TableHead className="text-right">Mass</TableHead>
                        <TableHead className="text-right">Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orderedWeights.slice(0, 8).map((w) => (
                        <TableRow key={`${w.ts}-${w.grams}`}>
                          <TableCell className="font-mono text-xs">
                            {"sampleId" in w && typeof w.sampleId === "string"
                              ? w.sampleId
                              : "SAMPLE-1"}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {w.grams.toFixed(1)} g
                          </TableCell>
                          <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                            {new Date(w.ts).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </TabsContent>

            <TabsContent value="anchor" className="mt-4">
              <form onSubmit={handleAnchorSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="sheet-anchor-grams">Sample weight</Label>
                  <InputGroup>
                    <InputGroupInput
                      id="sheet-anchor-grams"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={anchorGrams}
                      onChange={(e) => {
                        setAnchorGrams(e.target.value);
                        setAnchorFieldError(null);
                      }}
                      placeholder={
                        weights.length > 0
                          ? `Latest: ${weights[weights.length - 1].grams.toFixed(1)}`
                          : "e.g. 500.0"
                      }
                      className="h-10 md:h-9"
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>g</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sheet-anchor-pct">Meter moisture</Label>
                  <InputGroup>
                    <InputGroupInput
                      id="sheet-anchor-pct"
                      type="number"
                      step="0.1"
                      min="1"
                      max="95"
                      value={anchorPct}
                      onChange={(e) => {
                        setAnchorPct(e.target.value);
                        setAnchorFieldError(null);
                      }}
                      placeholder="e.g. 24.5"
                      aria-invalid={Boolean(anchorFieldError)}
                      className="h-10 md:h-9"
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>%</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {anchorFieldError ? (
                    <p className="text-xs text-status-danger-foreground">
                      {anchorFieldError}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Entered as a percentage (1–95%) and converted to a fraction on save.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sheet-anchor-sample">Sample ID</Label>
                  <InputGroup>
                    <InputGroupInput
                      id="sheet-anchor-sample"
                      value={anchorSampleId}
                      onChange={(e) => setAnchorSampleId(e.target.value)}
                      placeholder="SAMPLE-1"
                      className="h-10 font-mono md:h-9"
                    />
                  </InputGroup>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sheet-meter-label">Meter label / method</Label>
                  <InputGroup>
                    <InputGroupInput
                      id="sheet-meter-label"
                      value={meterLabel}
                      onChange={(e) => setMeterLabel(e.target.value)}
                      placeholder="Handheld Meter"
                      className="h-10 md:h-9"
                    />
                  </InputGroup>
                </div>

                <Button
                  type="submit"
                  className="h-10 w-full md:h-9"
                  disabled={anchorSubmitting}
                >
                  {anchorSubmitting ? "Saving..." : "Save moisture anchor"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}
