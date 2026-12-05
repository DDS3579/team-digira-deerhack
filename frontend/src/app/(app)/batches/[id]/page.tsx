"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Plus,
  Printer,
  RefreshCw,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActivityTimeline } from "@/components/dashboard/ActivityTimeline";
import { BandDurationsCard } from "@/components/dashboard/BandDurationsCard";
import { BatchInputsSheet } from "@/components/dashboard/BatchInputsCard";
import {
  DashboardSkeleton,
  RightAlertsTabs,
} from "@/components/dashboard/OverviewWorkspaceGrid";
import { SensorCards } from "@/components/dashboard/SensorCards";
import {
  BatchStatusBadge,
  DeviceStateBadge,
  ProfileStatusBadge,
  SourceBadge,
} from "@/components/dashboard/SourceBadge";
import { TemperatureChart } from "@/components/dashboard/TemperatureChart";
import { PageHeader } from "@/components/shared/PageHeader";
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
  const [copilotRunning, setCopilotRunning] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(0);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<"weight" | "anchor">("weight");
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);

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
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load batch details.",
      );
    } finally {
      setLoading(false);
    }
  }, [decodedId]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const handleRunCopilot = useCallback(async () => {
    if (!detail) return;
    setCopilotRunning(true);
    try {
      const latest = detail.readings[detail.readings.length - 1] ?? null;
      const age = latest ? Math.max(0, (lastSyncedAt - latest.ts) / 1000) : null;
      const gapMinutes = Math.round(detail.metrics.durations.gapMinutes);
      const res = await runCopilot(detail.batch.id, {
        latestTempC: latest?.T ?? null,
        readingAgeSeconds: age,
        hasAnchor: detail.anchor !== null,
        gapMinutes,
      });
      setRecommendations(res.data.activeRecommendations);
      setCopilotMocked(res.mocked);
      setLastCheckedAt(Date.now());
    } finally {
      setCopilotRunning(false);
    }
  }, [detail, lastSyncedAt]);

  useEffect(() => {
    if (!detail) return;
    const t = setTimeout(() => void handleRunCopilot(), 0);
    return () => clearTimeout(t);
  }, [detail?.batch.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !detail) {
    return <DashboardSkeleton />;
  }

  if (!detail) {
    return (
      <div className="space-y-4">
        <Link
          href="/batches"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <ArrowLeft className="size-3.5" />
          Back to Batches
        </Link>
        <Alert variant="warning">
          <AlertTriangle className="size-4" />
          <AlertTitle>Batch unavailable</AlertTitle>
          <AlertDescription>
            {errorMsg ?? `Batch "${decodedId}" was not found.`}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const latest = detail.readings[detail.readings.length - 1] ?? null;
  const ageSeconds = latest
    ? Math.max(0, (lastSyncedAt - latest.ts) / 1000)
    : null;
  const deviceStatus: DeviceHealthStatus =
    ageSeconds === null
      ? "unknown"
      : ageSeconds <= 30
        ? "online"
        : ageSeconds <= DEMO_PROCESS_PROFILE.staleAfterSeconds
          ? "delayed"
          : "offline";

  const missingEvidence: string[] = [];
  if (!detail.anchor) missingEvidence.push("Moisture meter anchor");
  if (detail.weights.length === 0) missingEvidence.push("Batch scale weight");

  async function handleWeight(input: WeightRecordInput) {
    await submitWeight(input);
    await load();
  }

  async function handleAnchor(input: MoistureAnchorInput) {
    await submitAnchor(input);
    await load();
  }

  async function handleAck(
    recId: string,
    input: AcknowledgeRecommendationInput,
  ) {
    await acknowledgeRecommendation(recId, decodedId, input);
    const nextStatus = input.status ?? "acknowledged";
    setRecommendations((prev) =>
      prev.map((r) => (r.id === recId ? { ...r, status: nextStatus } : r)),
    );
    await appendBatchEvent(decodedId, {
      type:
        nextStatus === "acknowledged"
          ? "alert_acknowledged"
          : "operator_action_recorded",
      actor: input.actor,
      payload: {
        recommendationId: recId,
        status: nextStatus,
        note: input.actionNote,
      },
    }).catch(() => undefined);
    await load();
  }

  async function handleNote(input: { actor: string; message: string }) {
    await appendBatchEvent(decodedId, {
      type: "operator_note",
      actor: input.actor,
      payload: { note: input.message },
    });
    await load();
  }

  async function handleComplete() {
    await updateBatch(decodedId, { status: "completed" });
    setBatchStatus("completed");
    setCompleteDialogOpen(false);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <Link
          href="/batches"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}
        >
          <ArrowLeft className="size-3.5" />
          All batches
        </Link>
      </div>

      <PageHeader
        title={<span className="font-mono">{detail.batch.id}</span>}
        description={`Started ${new Date(detail.batch.startedAt).toLocaleString()} · ${detail.readings.length} valid readings`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setSheetTab("weight");
                setSheetOpen(true);
              }}
            >
              <Plus className="size-3.5" />
              Log data
            </Button>
            {batchStatus === "active" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCompleteDialogOpen(true)}
              >
                <CheckCircle2 className="size-3.5" />
                Complete batch
              </Button>
            )}
            <Link
              href={`/card/${encodeURIComponent(detail.batch.id)}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Printer className="size-3.5" />
              Passport
            </Link>
          </>
        }
        meta={
          <>
            <SourceBadge source={detail.batch.source} />
            <BatchStatusBadge status={batchStatus} />
            <DeviceStateBadge status={deviceStatus} ageSeconds={ageSeconds} />
            <ProfileStatusBadge status={DEMO_PROCESS_PROFILE.status} />
          </>
        }
      />

      {errorMsg && (
        <Alert variant="warning">
          <AlertTriangle className="size-4" />
          <AlertTitle>Refresh error</AlertTitle>
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      <SensorCards
        latestReading={latest}
        readings={detail.readings}
        metrics={detail.metrics}
        profile={DEMO_PROCESS_PROFILE}
        onOpenLogSheet={(tab) => {
          setSheetTab(tab);
          setSheetOpen(true);
        }}
      />

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <TemperatureChart
            readings={detail.readings}
            gaps={detail.metrics.gaps}
            profile={DEMO_PROCESS_PROFILE}
          />
        </div>
        <div className="xl:col-span-4">
          <RightAlertsTabs
            recommendations={recommendations}
            alerts={detail.metrics.alerts}
            onRunCheck={handleRunCopilot}
            onAcknowledge={handleAck}
            running={copilotRunning}
            lastCheckedAt={lastCheckedAt}
            mocked={copilotMocked}
            isSim={detail.batch.source === "sim"}
          />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <BandDurationsCard
            durations={detail.metrics.durations}
            profile={DEMO_PROCESS_PROFILE}
          />
        </div>
        <div className="xl:col-span-5">
          <ActivityTimeline events={events} onAddNote={handleNote} />
        </div>
      </div>

      <Card className="rounded-xl border p-4 sm:p-5">
        <Tabs defaultValue="weights">
          <TabsList>
            <TabsTrigger value="weights">
              Weights ({detail.weights.length})
            </TabsTrigger>
            <TabsTrigger value="evidence">Evidence &amp; Anchor</TabsTrigger>
          </TabsList>

          <TabsContent value="weights" className="mt-4">
            {detail.weights.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No weight measurements logged yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sample ID</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead className="text-right">Mass (g)</TableHead>
                    <TableHead className="text-right">Tag</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...detail.weights].reverse().map((w) => (
                    <TableRow key={`${w.ts}-${w.grams}`}>
                      <TableCell className="font-mono text-xs">
                        {"sampleId" in w && typeof w.sampleId === "string"
                          ? w.sampleId
                          : "SAMPLE-1"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground tabular-nums">
                        {new Date(w.ts).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {w.grams.toFixed(1)} g
                      </TableCell>
                      <TableCell className="text-right">
                        {w.demoInput ? (
                          <Badge variant="warn">Demo input</Badge>
                        ) : (
                          <Badge variant="neutral">Manual entry</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>

          <TabsContent value="evidence" className="mt-4 space-y-3">
            <CardHeader className="p-0">
              <CardTitle className="text-sm font-medium">
                Moisture Anchor &amp; Traceability
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-0 text-sm">
              {detail.anchor ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">Meter reading</div>
                    <div className="mt-1 text-lg font-semibold tabular-nums">
                      {(detail.anchor.moisture * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">Sample mass</div>
                    <div className="mt-1 font-mono text-sm font-medium tabular-nums">
                      {detail.anchor.grams.toFixed(1)} g
                    </div>
                  </div>
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">Recorded</div>
                    <div className="mt-1 text-sm font-medium tabular-nums">
                      {new Date(detail.anchor.ts).toLocaleString()}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No handheld moisture meter anchor logged for this batch.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/quality"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Log quality / lab evidence
                </Link>
                <Link
                  href={`/business/batches/${encodeURIComponent(detail.batch.id)}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Open commercial economics
                </Link>
              </div>
            </CardContent>
          </TabsContent>
        </Tabs>
      </Card>

      <BatchInputsSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        defaultTab={sheetTab}
        batchId={detail.batch.id}
        isSim={detail.batch.source === "sim"}
        weights={detail.weights}
        onSubmitWeight={handleWeight}
        onSubmitAnchor={handleAnchor}
      />

      <AlertDialog
        open={completeDialogOpen}
        onOpenChange={setCompleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Complete batch {detail.batch.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              {missingEvidence.length > 0
                ? `Missing evidence: ${missingEvidence.join(" and ")}. Completion updates workflow status only and does not certify quality.`
                : "All basic batch evidence is logged. Completion marks this batch finished in the workflow."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {missingEvidence.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCompleteDialogOpen(false);
                  setSheetTab(detail.anchor ? "weight" : "anchor");
                  setSheetOpen(true);
                }}
              >
                Add evidence
              </Button>
            )}
            <AlertDialogAction onClick={() => void handleComplete()}>
              Complete anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
