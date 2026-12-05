"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Printer, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ActivityTimeline } from "@/components/dashboard/ActivityTimeline";
import { AlertLogCard } from "@/components/dashboard/AlertLogCard";
import { BandDurationsCard } from "@/components/dashboard/BandDurationsCard";
import { BatchInputsCard } from "@/components/dashboard/BatchInputsCard";
import { CopilotPanel } from "@/components/dashboard/CopilotPanel";
import { SensorCards } from "@/components/dashboard/SensorCards";
import {
  BatchStatusBadge,
  DeviceStateBadge,
  ProfileStatusBadge,
  SourceBadge,
} from "@/components/dashboard/SourceBadge";
import { TemperatureChart } from "@/components/dashboard/TemperatureChart";
import {
  acknowledgeRecommendation,
  appendBatchEvent,
  fetchBatchDetail,
  runCopilot,
  submitAnchor,
  submitWeight,
  updateBatch,
} from "@/lib/client/api";
import { DEMO_PROCESS_PROFILE } from "@/lib/client/mock-adapter";
import type { BatchDetail as LegacyBatchDetail } from "@/lib/contracts";
import type {
  AcknowledgeRecommendationInput,
  BatchEvent,
  BatchStatus,
  DeviceHealthStatus,
  MoistureAnchorInput,
  Recommendation,
  WeightRecordInput,
} from "@/lib/contracts/index";
import { computeBatchMetrics } from "@/lib/physics";

export default function BatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const decodedId = decodeURIComponent(id);
  const [detail, setDetail] = useState<LegacyBatchDetail | null>(null);
  const [events, setEvents] = useState<BatchEvent[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [batchStatus, setBatchStatus] = useState<BatchStatus>("active");
  const [copilotMocked, setCopilotMocked] = useState(false);
  const [completeWarning, setCompleteWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(0);

  const load = useCallback(async () => {
    try {
      const raw = (await fetchBatchDetail(decodedId)) as unknown as LegacyBatchDetail & {
        events?: BatchEvent[];
        batch: { status?: BatchStatus };
      };
      const metrics =
        raw.metrics ?? computeBatchMetrics(raw.readings, raw.weights, raw.anchor);
      setDetail({ ...raw, metrics });
      if (raw.events) setEvents(raw.events);
      if (raw.batch.status) setBatchStatus(raw.batch.status);
      setLastSyncedAt(Date.now());
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load batch details.");
    } finally {
      setLoading(false);
    }
  }, [decodedId]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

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
        <Link href="/batches" className={buttonVariants({ variant: "outline", size: "sm" })}>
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
    detail.readings.length > 0 ? detail.readings[detail.readings.length - 1] : null;
  const ageSeconds = latestReading && lastSyncedAt > 0
    ? Math.max(0, (lastSyncedAt - latestReading.ts) / 1000)
    : null;
  const deviceStatus: DeviceHealthStatus =
    ageSeconds === null
      ? "unknown"
      : ageSeconds <= 30
        ? "online"
        : ageSeconds <= DEMO_PROCESS_PROFILE.staleAfterSeconds
          ? "delayed"
          : "offline";

  async function handleRunCopilot() {
    if (!detail) return;
    const res = await runCopilot(detail.batch.id, {
      latestTempC: latestReading ? latestReading.T : null,
      readingAgeSeconds: ageSeconds,
      hasAnchor: detail.anchor !== null,
      gapMinutes: detail.metrics.durations.gapMinutes,
    });
    setRecommendations(res.data.activeRecommendations);
    setCopilotMocked(res.mocked);
  }

  async function handleAcknowledge(recId: string, input: AcknowledgeRecommendationInput) {
    if (!detail) return;
    const res = await acknowledgeRecommendation(recId, detail.batch.id, input);
    setRecommendations((prev) =>
      prev.map((r) => (r.id === recId ? { ...r, status: res.data.status } : r)),
    );
    setEvents((prev) => [
      ...prev,
      {
        id: `ack-${Date.now()}`,
        batchId: detail.batch.id,
        type: "alert_acknowledged",
        ts: Date.now(),
        actor: input.actor,
        payload: { recommendationId: recId, note: input.actionNote, status: res.data.status },
      },
    ]);
  }

  async function handleAddWeight(input: WeightRecordInput) {
    await submitWeight(input);
    await load();
  }

  async function handleSetAnchor(input: MoistureAnchorInput) {
    await submitAnchor(input);
    await load();
  }

  async function handleAddNote(actor: string, note: string) {
    if (!detail) return;
    const res = await appendBatchEvent(detail.batch.id, {
      type: "operator_note",
      actor,
      payload: { note },
    });
    setEvents((prev) => [...prev, res.data]);
  }

  async function handleCompleteBatch() {
    if (!detail) return;
    const missing: string[] = [];
    if (!detail.anchor) missing.push("handheld moisture-meter anchor");
    if (detail.weights.length === 0) missing.push("batch weight record");
    if (missing.length > 0 && !completeWarning) {
      setCompleteWarning(
        `Missing evidence: ${missing.join(", ")}. Completion is a workflow status, not certification — click Complete Batch again to confirm.`,
      );
      return;
    }
    setCompleteWarning(null);
    await updateBatch(detail.batch.id, { status: "completed" });
    setBatchStatus("completed");
    await load();
  }

  return (
    <div className="space-y-6">
      {/* Batch Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/batches" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <ArrowLeft className="mr-1 h-3.5 w-3.5" />
              Batches
            </Link>
            <h1 className="text-2xl font-bold font-mono text-slate-900">{detail.batch.id}</h1>
            <SourceBadge source={detail.batch.source} />
            <BatchStatusBadge status={batchStatus} />
            <ProfileStatusBadge status={DEMO_PROCESS_PROFILE.status} />
            <DeviceStateBadge status={deviceStatus} ageSeconds={ageSeconds} />
          </div>
          <p className="text-xs text-slate-500">
            Started {new Date(detail.batch.startedAt).toLocaleString()} · {detail.readings.length}{" "}
            readings · Profile {DEMO_PROCESS_PROFILE.name} (v{DEMO_PROCESS_PROFILE.version})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/card/${encodeURIComponent(detail.batch.id)}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" />
            Printable Passport
          </Link>
          {batchStatus !== "completed" && (
            <Button size="sm" variant="secondary" onClick={handleCompleteBatch}>
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              Complete Batch
            </Button>
          )}
        </div>
      </div>

      {completeWarning && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle className="text-sm font-semibold">Missing Evidence Warning</AlertTitle>
          <AlertDescription className="text-xs">{completeWarning}</AlertDescription>
        </Alert>
      )}

      <SensorCards
        source={detail.batch.source}
        latestReading={latestReading}
        metrics={detail.metrics}
      />

      <CopilotPanel
        recommendations={recommendations}
        onRunCopilot={handleRunCopilot}
        onAcknowledge={handleAcknowledge}
        mocked={copilotMocked}
      />

      <TemperatureChart readings={detail.readings} />

      <div className="grid gap-4 lg:grid-cols-2">
        <BandDurationsCard
          durations={detail.metrics.durations}
          gaps={detail.metrics.gaps}
        />
        <AlertLogCard alerts={detail.metrics.alerts} />
      </div>

      <BatchInputsCard
        batchId={detail.batch.id}
        weights={detail.weights}
        onAddWeight={handleAddWeight}
        onSetAnchor={handleSetAnchor}
      />

      {/* Weight History & Anchor Details */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-slate-900">Weight History</CardTitle>
          </CardHeader>
          <CardContent>
            {detail.weights.length === 0 ? (
              <p className="text-xs text-slate-500">No weight records entered.</p>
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
                        {new Date(w.ts).toLocaleTimeString()}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-medium">
                        {w.grams.toFixed(1)} g
                      </TableCell>
                      <TableCell>
                        {w.demoInput ? (
                          <Badge
                            variant="outline"
                            className="border-amber-300 bg-amber-50 text-amber-800 text-[10px]"
                          >
                            DEMO INPUT
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px]">
                            MANUAL ENTRY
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

        <Card className="bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-slate-900">
              Moisture Anchor &amp; Assumptions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-slate-700">
            {detail.anchor ? (
              <>
                <p>
                  <span className="font-semibold">Measured Meter Anchor:</span>{" "}
                  {(detail.anchor.moisture * 100).toFixed(1)}% at{" "}
                  {detail.anchor.grams.toFixed(1)} g
                </p>
                <p>
                  <span className="font-semibold">Recorded:</span>{" "}
                  {new Date(detail.anchor.ts).toLocaleString()}
                </p>
                <p className="text-slate-500">
                  Mass-balance estimate assumes constant dry matter for the same representative sample ID.
                </p>
              </>
            ) : (
              <p className="text-slate-500">
                No handheld moisture-meter anchor recorded. Any moisture range shown is an assumption-based estimate (75–85% initial moisture), not a measurement.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <ActivityTimeline events={events} onAddNote={handleAddNote} />
    </div>
  );
}
