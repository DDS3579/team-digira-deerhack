"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Printer, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { SourceBadge } from "@/components/dashboard/SourceBadge";
import { fetchBatchDetail } from "@/lib/client/api";
import type { BatchDetail } from "@/lib/contracts";

export default function PrintableBatchCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const decodedId = decodeURIComponent(id);
  const [detail, setDetail] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = (await fetchBatchDetail(decodedId)) as unknown as BatchDetail;
        if (active) {
          setDetail(data);
          setErrorMsg(null);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to load batch card.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [decodedId]);

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-slate-500">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Preparing batch card…
      </div>
    );
  }

  if (errorMsg || !detail) {
    return (
      <div className="space-y-4">
        <Link
          href="/batches"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Back to Batches
        </Link>
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle>Batch Card Unavailable</AlertTitle>
          <AlertDescription className="text-xs">
            {errorMsg ?? `Batch "${decodedId}" was not found.`}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const { batch, metrics, weights, readings } = detail;
  const { durations } = metrics;
  const totalMonitoredMinutes =
    durations.lowMinutes +
    durations.mainMinutes +
    durations.finalMinutes +
    durations.overMinutes;
  const hasDemoWeights = weights.some((w) => w.demoInput);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="print:hidden flex items-center justify-between">
        <Link
          href={`/batches/${encodeURIComponent(batch.id)}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Back to Details
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="mr-1.5 h-4 w-4" />
          Print Batch Card
        </Button>
      </div>

      {/* Printable Card */}
      <article className="rounded-xl border bg-white p-6 shadow-sm print:border-slate-400 print:shadow-none space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Alaichi Cardamom Drying Record
            </p>
            <h1 className="mt-1 text-2xl font-bold font-mono text-slate-900">
              Batch {batch.id}
            </h1>
            <p className="text-xs text-slate-600">
              Started: {new Date(batch.startedAt).toLocaleString()}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <SourceBadge source={batch.source} />
            {hasDemoWeights && (
              <Badge
                variant="outline"
                className="border-amber-300 bg-amber-50 text-amber-900 text-[10px]"
              >
                CONTAINS DEMO INPUT WEIGHTS
              </Badge>
            )}
          </div>
        </header>

        {/* Temperature & Coverage */}
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Temperature Summary &amp; Coverage
          </h2>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div className="rounded border p-2.5">
              <div className="text-xs text-slate-500">Monitored Duration</div>
              <div className="font-semibold">
                {totalMonitoredMinutes.toFixed(1)} min
              </div>
            </div>
            <div className="rounded border p-2.5">
              <div className="text-xs text-slate-500">Data Gaps (&gt;1 min)</div>
              <div className="font-semibold">
                {durations.gapMinutes.toFixed(1)} min ({metrics.gaps.length})
              </div>
            </div>
            <div className="rounded border p-2.5">
              <div className="text-xs text-slate-500">Max Observed Temp</div>
              <div className="font-semibold">
                {durations.maxTempC !== null
                  ? `${durations.maxTempC.toFixed(1)} °C`
                  : "—"}
              </div>
            </div>
            <div className="rounded border p-2.5">
              <div className="text-xs text-slate-500">Low (&lt;45°C)</div>
              <div className="font-semibold">{durations.lowMinutes.toFixed(1)} min</div>
            </div>
            <div className="rounded border p-2.5">
              <div className="text-xs text-slate-500">Main (45–55°C)</div>
              <div className="font-semibold">{durations.mainMinutes.toFixed(1)} min</div>
            </div>
            <div className="rounded border p-2.5">
              <div className="text-xs text-slate-500">Final (55–65°C) / Over (&gt;65°C)</div>
              <div className="font-semibold">
                {durations.finalMinutes.toFixed(1)} / {durations.overMinutes.toFixed(1)} min
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Total valid readings: {readings.length} · Band-transition alerts:{" "}
            {metrics.alerts.length}
          </p>
        </section>

        {/* Weights & Moisture Estimate */}
        <section className="space-y-2 border-t pt-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Measured Weights &amp; Estimated Moisture
          </h2>
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <div className="rounded border p-2.5">
              <div className="text-xs text-slate-500">Initial Weight</div>
              <div className="font-semibold">
                {metrics.initialWeightGrams !== null
                  ? `${metrics.initialWeightGrams.toFixed(1)} g`
                  : "—"}
              </div>
            </div>
            <div className="rounded border p-2.5">
              <div className="text-xs text-slate-500">Latest Weight</div>
              <div className="font-semibold">
                {metrics.latestWeightGrams !== null
                  ? `${metrics.latestWeightGrams.toFixed(1)} g`
                  : "—"}
              </div>
            </div>
            <div className="rounded border p-2.5">
              <div className="text-xs text-slate-500">Weight Remaining (Measured)</div>
              <div className="font-semibold">
                {metrics.weightRemainingPercent !== null
                  ? `${metrics.weightRemainingPercent.toFixed(1)}%`
                  : "—"}
              </div>
            </div>
          </div>

          <div className="rounded border bg-slate-50 p-3 text-xs space-y-1">
            {metrics.moistureEstimate.kind === "anchored" ? (
              <>
                <div className="font-semibold text-slate-900">
                  Anchored Moisture Estimate (Handheld Meter)
                </div>
                <div>
                  Current estimated moisture:{" "}
                  <span className="font-semibold">
                    {metrics.moistureEstimate.currentMoistureFraction !== null
                      ? `${(metrics.moistureEstimate.currentMoistureFraction * 100).toFixed(1)}%`
                      : "Invalid / Unavailable"}
                  </span>{" "}
                  · Target weight at 11% moisture:{" "}
                  <span className="font-semibold">
                    {metrics.moistureEstimate.targetWeightAt11PercentGrams.toFixed(1)} g
                  </span>
                </div>
                <div className="text-slate-600">
                  Anchor: {metrics.moistureEstimate.anchorGrams.toFixed(1)} g at{" "}
                  {(metrics.moistureEstimate.anchorMoistureFraction * 100).toFixed(1)}% (
                  {new Date(metrics.moistureEstimate.anchorTs).toLocaleString()})
                </div>
              </>
            ) : metrics.moistureEstimate.kind === "estimated_range" ? (
              <>
                <div className="font-semibold text-slate-900">
                  {metrics.moistureEstimate.label} (Assumed 75–85% starting moisture)
                </div>
                <div>
                  Estimated current moisture range:{" "}
                  <span className="font-semibold">
                    {metrics.moistureEstimate.estimatedMoistureMinFraction !== null &&
                    metrics.moistureEstimate.estimatedMoistureMaxFraction !== null
                      ? `${(metrics.moistureEstimate.estimatedMoistureMinFraction * 100).toFixed(0)}–${(metrics.moistureEstimate.estimatedMoistureMaxFraction * 100).toFixed(0)}%`
                      : "Insufficient weight data"}
                  </span>
                  {metrics.moistureEstimate.targetWeightAt11PercentMinGrams !== null &&
                    metrics.moistureEstimate.targetWeightAt11PercentMaxGrams !== null && (
                      <>
                        {" "}
                        · 11% target weight range:{" "}
                        <span className="font-semibold">
                          {metrics.moistureEstimate.targetWeightAt11PercentMinGrams.toFixed(0)}–
                          {metrics.moistureEstimate.targetWeightAt11PercentMaxGrams.toFixed(0)} g
                        </span>
                      </>
                    )}
                </div>
              </>
            ) : (
              <div className="text-red-700">{metrics.moistureEstimate.reason}</div>
            )}
          </div>
        </section>

        {/* Mandatory Limitations Disclaimer */}
        <footer className="border-t pt-4 text-xs text-slate-600 space-y-1">
          <p className="font-semibold text-slate-900">
            Decision-support record, not a quality certificate.
          </p>
          <p>
            DHT11 measures air temperature (max 50°C) and relative humidity at the
            sensor location, not internal pod moisture. Proposed temperature bands require
            local practitioner confirmation.
          </p>
        </footer>
      </article>
    </div>
  );
}
