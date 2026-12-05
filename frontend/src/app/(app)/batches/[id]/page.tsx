"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Printer, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertLogCard } from "@/components/dashboard/AlertLogCard";
import { BandDurationsCard } from "@/components/dashboard/BandDurationsCard";
import { SensorCards } from "@/components/dashboard/SensorCards";
import { SourceBadge } from "@/components/dashboard/SourceBadge";
import { TemperatureChart } from "@/components/dashboard/TemperatureChart";
import { fetchBatchDetail } from "@/lib/client/api";
import type { BatchDetail } from "@/lib/contracts";

export default function BatchDetailPage({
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
        const data = await fetchBatchDetail(decodedId);
        if (active) {
          setDetail(data);
          setErrorMsg(null);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to load batch details.",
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
        Loading batch {decodedId}…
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
          <AlertTitle>Batch Unavailable</AlertTitle>
          <AlertDescription className="text-xs">
            {errorMsg ?? `Batch "${decodedId}" was not found.`}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const latestReading =
    detail.readings.length > 0
      ? detail.readings[detail.readings.length - 1]
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/batches"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ArrowLeft className="mr-1 h-3.5 w-3.5" />
              Batches
            </Link>
            <h1 className="text-2xl font-bold font-mono text-slate-900">
              {detail.batch.id}
            </h1>
            <SourceBadge source={detail.batch.source} />
          </div>
          <p className="text-xs text-slate-500">
            Started {new Date(detail.batch.startedAt).toLocaleString()} ·{" "}
            {detail.readings.length} readings
          </p>
        </div>

        <Link
          href={`/card/${encodeURIComponent(detail.batch.id)}`}
          className={buttonVariants()}
        >
          <Printer className="mr-1.5 h-4 w-4" />
          Printable Batch Card
        </Link>
      </div>

      <SensorCards
        source={detail.batch.source}
        latestReading={latestReading}
        metrics={detail.metrics}
      />

      <TemperatureChart readings={detail.readings} />

      <div className="grid gap-4 lg:grid-cols-2">
        <BandDurationsCard
          durations={detail.metrics.durations}
          gaps={detail.metrics.gaps}
        />
        <AlertLogCard alerts={detail.metrics.alerts} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Weight History */}
        <Card className="bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-slate-900">
              Recorded Weight History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {detail.weights.length === 0 ? (
              <p className="text-sm text-slate-500">No weights recorded.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Weight</TableHead>
                    <TableHead>Flag</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.weights.map((w, idx) => (
                    <TableRow key={`${w.ts}-${idx}`}>
                      <TableCell className="text-xs text-slate-600">
                        {new Date(w.ts).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-medium">
                        {w.grams.toFixed(1)} g
                      </TableCell>
                      <TableCell>
                        {w.demoInput ? (
                          <Badge
                            variant="outline"
                            className="border-amber-300 bg-amber-50 text-amber-900 text-[10px]"
                          >
                            DEMO INPUT
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px]">
                            Scale
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Anchor & Data Gaps */}
        <Card className="bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-slate-900">
              Meter Anchor &amp; Data Gaps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <div className="text-xs font-medium text-slate-500">
                Handheld Moisture-Meter Anchor
              </div>
              {detail.anchor ? (
                <div className="mt-1 rounded-lg border bg-sky-50/50 p-3 text-xs space-y-1">
                  <div>
                    Sample weight:{" "}
                    <span className="font-semibold">{detail.anchor.grams.toFixed(1)} g</span>
                  </div>
                  <div>
                    Meter moisture:{" "}
                    <span className="font-semibold">
                      {(detail.anchor.moisture * 100).toFixed(1)}%
                    </span>{" "}
                    ({detail.anchor.moisture.toFixed(2)} fraction)
                  </div>
                  <div className="text-slate-500">
                    Recorded {new Date(detail.anchor.ts).toLocaleString()}
                  </div>
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  No meter anchor recorded. Moisture uses the assumed 75–85% starting range.
                </p>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500">
                Data Gaps (&gt;1 minute)
              </div>
              {detail.metrics.gaps.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500">No data gaps recorded.</p>
              ) : (
                <ul className="mt-1 space-y-1 text-xs">
                  {detail.metrics.gaps.map((g, idx) => (
                    <li key={`${g.startTs}-${idx}`} className="flex justify-between rounded border p-2">
                      <span>
                        {new Date(g.startTs).toLocaleTimeString()} →{" "}
                        {new Date(g.endTs).toLocaleTimeString()}
                      </span>
                      <span className="font-medium">
                        {g.durationMinutes.toFixed(1)} min
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
