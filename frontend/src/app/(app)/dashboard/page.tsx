"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  MoreHorizontal,
  Play,
  Plus,
  Printer,
  RefreshCw,
} from "lucide-react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import { UsbSerialButton } from "@/components/dashboard/UsbSerialButton";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  acknowledgeRecommendation,
  appendBatchEvent,
  createBatch,
  fetchBatchDetail,
  fetchBatches,
  runCopilot,
  submitAnchor,
  submitWeight,
  triggerSimulation,
  updateBatch,
} from "@/lib/client/api";
import { DEMO_PROCESS_PROFILE } from "@/lib/client/mock-adapter";
import type {
  BatchDetail as LegacyBatchDetail,
  BatchSummary as LegacyBatchSummary,
  DataSource,
  SensorReading,
} from "@/lib/contracts";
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
import { generateSimulatedBatch } from "@/lib/simulator";

const POLL_INTERVAL_MS = 2000;

function deriveDeviceState(
  latest: SensorReading | null,
  nowTs: number,
): { status: DeviceHealthStatus; ageSeconds: number | null } {
  if (!latest) return { status: "unknown", ageSeconds: null };
  const ageSeconds = Math.max(0, (nowTs - latest.ts) / 1000);
  if (ageSeconds <= 30) return { status: "online", ageSeconds };
  if (ageSeconds <= DEMO_PROCESS_PROFILE.staleAfterSeconds) {
    return { status: "delayed", ageSeconds };
  }
  return { status: "offline", ageSeconds };
}

function formatSyncAge(ts: number | null): string {
  if (!ts) return "Never";
  const secs = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (secs < 5) return "just now";
  if (secs < 60) return `${secs}s ago`;
  return `${Math.round(secs / 60)}m ago`;
}

export default function DashboardPage() {
  const [mode, setMode] = useState<DataSource>("live");
  const [batches, setBatches] = useState<LegacyBatchSummary[]>([]);
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const [detail, setDetail] = useState<LegacyBatchDetail | null>(null);
  const [localSimDetail, setLocalSimDetail] = useState<LegacyBatchDetail>(() =>
    generateSimulatedBatch(),
  );
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [events, setEvents] = useState<BatchEvent[]>([]);
  const [batchStatus, setBatchStatus] = useState<BatchStatus>("active");
  const [copilotMocked, setCopilotMocked] = useState(false);
  const [copilotRunning, setCopilotRunning] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);
  const [apiOnline, setApiOnline] = useState(true);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<"weight" | "anchor">("weight");
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);

  const loadLiveOrApiData = useCallback(async () => {
    try {
      const list = await fetchBatches();
      setApiOnline(true);
      setErrorMsg(null);
      setBatches(list as unknown as LegacyBatchSummary[]);

      const matching = list.filter((b) => b.source === mode);
      const targetId =
        activeBatchId && matching.some((b) => b.id === activeBatchId)
          ? activeBatchId
          : matching[0]?.id ?? null;

      if (targetId !== activeBatchId) {
        setActiveBatchId(targetId);
      }

      if (targetId) {
        const raw = (await fetchBatchDetail(targetId)) as unknown as LegacyBatchDetail & {
          events?: BatchEvent[];
          batch: { status?: BatchStatus };
        };
        const metrics =
          raw.metrics ?? computeBatchMetrics(raw.readings, raw.weights, raw.anchor);
        setDetail({ ...raw, metrics });
        if (raw.events) setEvents(raw.events);
        if (raw.batch.status) setBatchStatus(raw.batch.status);
      } else if (mode === "live") {
        setDetail(null);
      }
      setLastUpdated(Date.now());
    } catch (err) {
      setApiOnline(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "API unavailable — keeping last received data.",
      );
    } finally {
      setLoading(false);
    }
  }, [activeBatchId, mode]);

  useEffect(() => {
    const initial = setTimeout(() => void loadLiveOrApiData(), 0);
    const id = setInterval(() => void loadLiveOrApiData(), POLL_INTERVAL_MS);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
    };
  }, [loadLiveOrApiData]);

  const activeDetail =
    mode === "sim" && (!apiOnline || !detail) ? localSimDetail : detail;
  const isSim = mode === "sim";
  const matchingBatches = batches.filter((b) => b.source === mode);

  const readings = activeDetail?.readings ?? [];
  const latestReading =
    readings.length > 0 ? readings[readings.length - 1] : null;
  const deviceHealth = deriveDeviceState(
    latestReading,
    lastUpdated ?? 1_796_500_000_000,
  );

  const handleRunCopilot = useCallback(async () => {
    if (!activeDetail) return;
    setCopilotRunning(true);
    try {
      const gapMinutes = Math.round(activeDetail.metrics.durations.gapMinutes);
      const res = await runCopilot(activeDetail.batch.id, {
        latestTempC: latestReading?.T ?? null,
        readingAgeSeconds: deviceHealth.ageSeconds,
        hasAnchor: activeDetail.anchor !== null,
        gapMinutes,
      });
      setRecommendations(res.data.activeRecommendations);
      setCopilotMocked(res.mocked);
      setLastCheckedAt(Date.now());
    } finally {
      setCopilotRunning(false);
    }
  }, [activeDetail, latestReading, deviceHealth.ageSeconds]);

  useEffect(() => {
    if (!activeDetail) return;
    const t = setTimeout(() => void handleRunCopilot(), 0);
    return () => clearTimeout(t);
  }, [activeDetail?.batch.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleStartLiveBatch() {
    setErrorMsg(null);
    const id = `B-LIVE-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}`;
    try {
      await createBatch({ id, source: "live", originDistrict: "Kiln 1" });
      setMode("live");
      setActiveBatchId(id);
      await loadLiveOrApiData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to start live batch.",
      );
    }
  }

  async function handleRunSimulation() {
    setErrorMsg(null);
    try {
      await triggerSimulation();
      await loadLiveOrApiData();
    } catch {
      setLocalSimDetail(generateSimulatedBatch());
      setLastUpdated(Date.now());
    }
  }

  async function handleSubmitWeight(input: WeightRecordInput) {
    if (mode === "sim" && !apiOnline) {
      setLocalSimDetail((prev) => {
        const nextWeights = [
          ...prev.weights,
          {
            batchId: prev.batch.id,
            ts: Date.now(),
            grams: input.grams,
            demoInput: input.demoInput,
          },
        ];
        return {
          ...prev,
          weights: nextWeights,
          metrics: computeBatchMetrics(prev.readings, nextWeights, prev.anchor),
        };
      });
      return;
    }
    await submitWeight(input);
    await loadLiveOrApiData();
  }

  async function handleSubmitAnchor(input: MoistureAnchorInput) {
    if (mode === "sim" && !apiOnline) {
      setLocalSimDetail((prev) => {
        const nextAnchor = {
          batchId: prev.batch.id,
          ts: Date.now(),
          grams: input.grams,
          moisture: input.moistureFraction,
        };
        return {
          ...prev,
          anchor: nextAnchor,
          metrics: computeBatchMetrics(prev.readings, prev.weights, nextAnchor),
        };
      });
      return;
    }
    await submitAnchor(input);
    await loadLiveOrApiData();
  }

  async function handleAcknowledge(
    recId: string,
    input: AcknowledgeRecommendationInput,
  ) {
    if (!activeDetail) return;
    await acknowledgeRecommendation(recId, activeDetail.batch.id, input);
    const nextStatus = input.status ?? "acknowledged";
    setRecommendations((prev) =>
      prev.map((r) => (r.id === recId ? { ...r, status: nextStatus } : r)),
    );
    if (apiOnline) {
      await appendBatchEvent(activeDetail.batch.id, {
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
      await loadLiveOrApiData();
    }
  }

  async function handleAddNote(input: { actor: string; message: string }) {
    if (!activeDetail) return;
    if (apiOnline) {
      await appendBatchEvent(activeDetail.batch.id, {
        type: "operator_note",
        actor: input.actor,
        payload: { note: input.message },
      });
      await loadLiveOrApiData();
    } else {
      setEvents((prev) => [
        {
          id: `note-${Date.now()}`,
          batchId: activeDetail.batch.id,
          ts: Date.now(),
          type: "operator_note",
          actor: input.actor,
          payload: { note: input.message },
        },
        ...prev,
      ]);
    }
  }

  async function handleCompleteBatch() {
    if (!activeDetail) return;
    if (apiOnline) {
      await updateBatch(activeDetail.batch.id, { status: "completed" });
    }
    setBatchStatus("completed");
    setCompleteDialogOpen(false);
    await loadLiveOrApiData();
  }

  if (loading && !activeDetail) {
    return <DashboardSkeleton />;
  }

  const criticalOpen = recommendations.filter(
    (r) => r.status === "open" && r.severity === "critical",
  );

  const missingEvidence: string[] = [];
  if (activeDetail) {
    if (!activeDetail.anchor) missingEvidence.push("Moisture meter anchor");
    if (activeDetail.weights.length === 0) missingEvidence.push("Batch scale weight");
  }

  const gapMinutes = activeDetail
    ? Math.round(activeDetail.metrics.durations.gapMinutes)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Live kiln temperature, exposure tracking, and batch decision support."
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <Tabs
              value={mode}
              onValueChange={(v) => setMode(v as DataSource)}
              className="w-full sm:w-auto"
            >
              <TabsList className="grid w-full grid-cols-2 sm:w-auto">
                <TabsTrigger value="live" className="gap-1.5">
                  <span className="relative flex size-2" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-ok opacity-75 motion-reduce:animate-none" />
                    <span className="relative inline-flex size-2 rounded-full bg-status-ok" />
                  </span>
                  LIVE
                </TabsTrigger>
                <TabsTrigger value="sim">SIMULATION</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2">
              {matchingBatches.length > 1 && activeDetail && (
                <Select
                  value={activeDetail.batch.id}
                  onValueChange={(val) => {
                    if (val) setActiveBatchId(val);
                  }}
                >
                  <SelectTrigger className="h-10 min-w-[160px] font-mono text-xs sm:h-8">
                    <SelectValue placeholder="Select batch" />
                  </SelectTrigger>
                  <SelectContent>
                    {matchingBatches.map((b) => (
                      <SelectItem key={b.id} value={b.id} className="font-mono text-xs">
                        {b.id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {mode === "sim" ? (
                <Button
                  variant="outline"
                  className="h-10 sm:h-8"
                  onClick={() => void handleRunSimulation()}
                >
                  <RefreshCw className="size-3.5" />
                  Regenerate SIM
                </Button>
              ) : (
                <UsbSerialButton
                  activeBatchId={activeBatchId}
                  onEnsureLiveBatch={async () => {
                    if (activeBatchId) return activeBatchId;
                    const id = `B-LIVE-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}`;
                    await createBatch({ id, source: "live", originDistrict: "Kiln 1" });
                    setMode("live");
                    setActiveBatchId(id);
                    return id;
                  }}
                  onReadingSent={() => void loadLiveOrApiData()}
                />
              )}

              {activeDetail && (
                <>
                  <Button
                    className="h-10 flex-1 sm:h-8 sm:flex-none"
                    onClick={() => {
                      setSheetTab("weight");
                      setSheetOpen(true);
                    }}
                  >
                    <Plus className="size-4" />
                    Log data
                  </Button>

                  {batchStatus === "active" && (
                    <Button
                      variant="outline"
                      className="h-10 sm:h-8"
                      onClick={() => setCompleteDialogOpen(true)}
                    >
                      <CheckCircle2 className="size-3.5" />
                      Complete batch
                    </Button>
                  )}

                  {/* Desktop secondary links */}
                  <Link
                    href={`/batches/${encodeURIComponent(activeDetail.batch.id)}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "hidden sm:inline-flex",
                    })}
                  >
                    Workspace
                    <ExternalLink className="size-3.5" />
                  </Link>
                  <Link
                    href={`/card/${encodeURIComponent(activeDetail.batch.id)}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "hidden sm:inline-flex",
                    })}
                  >
                    <Printer className="size-3.5" />
                    Passport
                  </Link>

                  {/* Mobile More menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-10 sm:hidden"
                          aria-label="More batch actions"
                        />
                      }
                    >
                      <MoreHorizontal className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        render={
                          <Link
                            href={`/batches/${encodeURIComponent(activeDetail.batch.id)}`}
                          />
                        }
                      >
                        <ExternalLink className="size-4" />
                        Batch workspace
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        render={
                          <Link
                            href={`/card/${encodeURIComponent(activeDetail.batch.id)}`}
                          />
                        }
                      >
                        <Printer className="size-4" />
                        Batch passport
                      </DropdownMenuItem>
                      {mode === "live" && (
                        <DropdownMenuItem onClick={() => void handleStartLiveBatch()}>
                          <Play className="size-4" />
                          Start new live batch
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
          </div>
        }
        meta={
          activeDetail ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="outline" className="font-mono">
                {activeDetail.batch.id}
              </Badge>
              <SourceBadge source={activeDetail.batch.source} />
              <BatchStatusBadge status={batchStatus} />
              <DeviceStateBadge
                status={deviceHealth.status}
                ageSeconds={deviceHealth.ageSeconds}
              />

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Badge
                      variant={apiOnline ? "neutral" : "warn"}
                      dot
                      pulseDot={apiOnline}
                      className="cursor-help tabular-nums"
                    >
                      {apiOnline
                        ? `Synced ${formatSyncAge(lastUpdated)}`
                        : `Stale · ${formatSyncAge(lastUpdated)}`}
                    </Badge>
                  }
                />
                <TooltipContent>
                  {lastUpdated
                    ? `Last synced ${new Date(lastUpdated).toLocaleTimeString()}`
                    : "Not synced yet"}
                </TooltipContent>
              </Tooltip>

              <div className="inline-flex items-center gap-1">
                <ProfileStatusBadge status={DEMO_PROCESS_PROFILE.status} />
                <Popover>
                  <PopoverTrigger
                    render={
                      <button
                        type="button"
                        className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label="Process profile details"
                      >
                        <Info className="size-3.5" />
                      </button>
                    }
                  />
                  <PopoverContent className="w-72 space-y-2 text-xs">
                    <div className="font-medium text-foreground">
                      {DEMO_PROCESS_PROFILE.name} ({DEMO_PROCESS_PROFILE.version})
                    </div>
                    <p className="text-muted-foreground">
                      {DEMO_PROCESS_PROFILE.sourceNote}
                    </p>
                    <div className="flex justify-between border-t pt-2 tabular-nums">
                      <span className="text-muted-foreground">Valid readings</span>
                      <span className="font-medium">{readings.length}</span>
                    </div>
                    <div className="flex justify-between tabular-nums">
                      <span className="text-muted-foreground">Data gaps</span>
                      <span className="font-medium">{gapMinutes} min</span>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          ) : null
        }
      />

      {!apiOnline && (
        <Alert variant="warning">
          <AlertTriangle className="size-4" />
          <AlertTitle>Polling paused — showing last received data</AlertTitle>
          <AlertDescription>
            {errorMsg ?? "Backend API unreachable."} Your open forms and notes are preserved.
          </AlertDescription>
        </Alert>
      )}

      {criticalOpen.length > 0 && (
        <Alert variant="destructive" aria-live="polite">
          <AlertOctagon className="size-4" />
          <AlertTitle>
            {criticalOpen.length} critical process check
            {criticalOpen.length > 1 ? "s" : ""} open
          </AlertTitle>
          <AlertDescription>
            {criticalOpen[0].title} — {criticalOpen[0].observation}
          </AlertDescription>
          <AlertAction>
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                document
                  .getElementById("alerts-tabs-card")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              Review
            </Button>
          </AlertAction>
        </Alert>
      )}

      {!activeDetail ? (
        <Empty className="min-h-[320px] border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Play className="size-5" />
            </EmptyMedia>
            <EmptyTitle>No live batch yet</EmptyTitle>
            <EmptyDescription>
              Start a live batch to ingest ESP32-S3 telemetry, or switch to SIMULATION to inspect a 24-hour demonstration batch.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => void handleStartLiveBatch()}>
              <Play className="size-4" />
              Start live batch
            </Button>
            <Button variant="outline" onClick={() => setMode("sim")}>
              Switch to simulation
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <SensorCards
            latestReading={latestReading}
            readings={readings}
            metrics={activeDetail.metrics}
            profile={DEMO_PROCESS_PROFILE}
            onOpenLogSheet={(tab) => {
              setSheetTab(tab);
              setSheetOpen(true);
            }}
          />

          <div className="grid gap-4 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <TemperatureChart
                readings={readings}
                gaps={activeDetail.metrics.gaps}
                profile={DEMO_PROCESS_PROFILE}
              />
            </div>
            <div className="xl:col-span-4">
              <RightAlertsTabs
                recommendations={recommendations}
                alerts={activeDetail.metrics.alerts}
                onRunCheck={handleRunCopilot}
                onAcknowledge={handleAcknowledge}
                running={copilotRunning}
                lastCheckedAt={lastCheckedAt}
                mocked={copilotMocked}
                isSim={isSim}
              />
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <BandDurationsCard
                durations={activeDetail.metrics.durations}
                profile={DEMO_PROCESS_PROFILE}
              />
            </div>
            <div className="xl:col-span-5">
              <ActivityTimeline events={events} onAddNote={handleAddNote} />
            </div>
          </div>

          <BatchInputsSheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            defaultTab={sheetTab}
            batchId={activeDetail.batch.id}
            isSim={isSim}
            weights={activeDetail.weights}
            onSubmitWeight={handleSubmitWeight}
            onSubmitAnchor={handleSubmitAnchor}
          />

          <AlertDialog
            open={completeDialogOpen}
            onOpenChange={setCompleteDialogOpen}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Complete batch {activeDetail.batch.id}?
                </AlertDialogTitle>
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
                      setSheetTab(activeDetail.anchor ? "weight" : "anchor");
                      setSheetOpen(true);
                    }}
                  >
                    Add evidence
                  </Button>
                )}
                <AlertDialogAction onClick={() => void handleCompleteBatch()}>
                  Complete anyway
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  );
}
