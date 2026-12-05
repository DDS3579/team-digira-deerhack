"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileText, Play, Printer, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { UsbSerialButton } from "@/components/dashboard/UsbSerialButton";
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

function deriveDeviceState(latest: SensorReading | null, nowTs: number): {
  status: DeviceHealthStatus;
  ageSeconds: number | null;
} {
  if (!latest) return { status: "unknown", ageSeconds: null };
  const ageSeconds = Math.max(0, (nowTs - latest.ts) / 1000);
  if (ageSeconds <= 30) return { status: "online", ageSeconds };
  if (ageSeconds <= DEMO_PROCESS_PROFILE.staleAfterSeconds) {
    return { status: "delayed", ageSeconds };
  }
  return { status: "offline", ageSeconds };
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
  const [apiOnline, setApiOnline] = useState(true);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [completeWarning, setCompleteWarning] = useState<string | null>(null);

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
      } else {
        setDetail(null);
      }
      setLastUpdated(Date.now());
    } catch (err) {
      setApiOnline(false);
      setErrorMsg(err instanceof Error ? err.message : "Unable to reach the Alaichi API.");
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [activeBatchId, mode]);

  useEffect(() => {
    const initial = setTimeout(() => void loadLiveOrApiData(), 0);
    const timer = setInterval(() => void loadLiveOrApiData(), POLL_INTERVAL_MS);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [loadLiveOrApiData]);

  const activeDetail = mode === "sim" ? detail ?? localSimDetail : detail;
  const latestReading =
    activeDetail && activeDetail.readings.length > 0
      ? activeDetail.readings[activeDetail.readings.length - 1]
      : null;

  const referenceTime = lastUpdated ?? latestReading?.ts ?? 0;
  const deviceState = deriveDeviceState(latestReading, referenceTime);

  const handleRunCopilot = useCallback(async () => {
    if (!activeDetail) return;
    const res = await runCopilot(activeDetail.batch.id, {
      latestTempC: latestReading ? latestReading.T : null,
      readingAgeSeconds: deviceState.ageSeconds,
      hasAnchor: activeDetail.anchor !== null,
      gapMinutes: activeDetail.metrics.durations.gapMinutes,
    });
    setRecommendations(res.data.activeRecommendations);
    setCopilotMocked(res.mocked);
  }, [activeDetail, deviceState.ageSeconds, latestReading]);

  async function handleCreateLiveBatch(): Promise<string> {
    const id = `B-LIVE-${new Date().toISOString().slice(11, 19).replaceAll(":", "")}`;
    await createBatch({ id, source: "live", startImmediately: true });
    setActiveBatchId(id);
    setBatchStatus("active");
    await loadLiveOrApiData();
    return id;
  }

  async function handleRunSimulation() {
    if (apiOnline) {
      const sim = (await triggerSimulation()) as unknown as LegacyBatchDetail;
      const metrics = sim.metrics ?? computeBatchMetrics(sim.readings, sim.weights, sim.anchor);
      setActiveBatchId(sim.batch.id);
      setDetail({ ...sim, metrics });
      await loadLiveOrApiData();
    } else {
      setLocalSimDetail(generateSimulatedBatch());
    }
  }

  async function handleAddWeight(input: WeightRecordInput) {
    if (mode === "sim" && !apiOnline) {
      const nextWeights = [
        ...localSimDetail.weights,
        { batchId: input.batchId, grams: input.grams, demoInput: input.demoInput, ts: Date.now() },
      ];
      setLocalSimDetail({
        ...localSimDetail,
        weights: nextWeights,
        metrics: computeBatchMetrics(localSimDetail.readings, nextWeights, localSimDetail.anchor),
      });
      return;
    }
    await submitWeight(input);
    await loadLiveOrApiData();
  }

  async function handleSetAnchor(input: MoistureAnchorInput) {
    if (mode === "sim" && !apiOnline) {
      const nextAnchor = {
        batchId: input.batchId,
        grams: input.grams,
        moisture: input.moistureFraction,
        ts: Date.now(),
      };
      setLocalSimDetail({
        ...localSimDetail,
        anchor: nextAnchor,
        metrics: computeBatchMetrics(localSimDetail.readings, localSimDetail.weights, nextAnchor),
      });
      return;
    }
    await submitAnchor(input);
    await loadLiveOrApiData();
  }

  async function handleAcknowledge(recId: string, input: AcknowledgeRecommendationInput) {
    if (!activeDetail) return;
    const res = await acknowledgeRecommendation(recId, activeDetail.batch.id, input);
    setRecommendations((prev) =>
      prev.map((r) => (r.id === recId ? { ...r, status: res.data.status } : r)),
    );
    setEvents((prev) => [
      ...prev,
      {
        id: `ack-${Date.now()}`,
        batchId: activeDetail.batch.id,
        type: "alert_acknowledged",
        ts: Date.now(),
        actor: input.actor,
        payload: { recommendationId: recId, note: input.actionNote, status: res.data.status },
      },
    ]);
  }

  async function handleAddNote(actor: string, note: string) {
    if (!activeDetail) return;
    const res = await appendBatchEvent(activeDetail.batch.id, {
      type: "operator_note",
      actor,
      payload: { note },
    });
    setEvents((prev) => [...prev, res.data]);
  }

  async function handleCompleteBatch() {
    if (!activeDetail) return;
    const missing: string[] = [];
    if (!activeDetail.anchor) missing.push("handheld moisture-meter anchor");
    if (activeDetail.weights.length === 0) missing.push("batch weight record");
    if (missing.length > 0 && !completeWarning) {
      setCompleteWarning(
        `Missing evidence: ${missing.join(", ")}. Completion is a workflow status, not certification — click Complete Batch again to confirm.`,
      );
      return;
    }
    setCompleteWarning(null);
    await updateBatch(activeDetail.batch.id, { status: "completed" });
    setBatchStatus("completed");
    await loadLiveOrApiData();
  }

  const filteredBatches = batches.filter((b) => b.source === mode);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Kiln Overview
            </h1>
            <SourceBadge source={mode} />
            {activeDetail && (
              <>
                <Badge variant="outline" className="font-mono text-xs">
                  {activeDetail.batch.id}
                </Badge>
                <BatchStatusBadge status={batchStatus} />
                <ProfileStatusBadge status={DEMO_PROCESS_PROFILE.status} />
                <DeviceStateBadge
                  status={mode === "sim" ? "online" : deviceState.status}
                  ageSeconds={deviceState.ageSeconds}
                />
              </>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Profile: {DEMO_PROCESS_PROFILE.name} (v{DEMO_PROCESS_PROFILE.version}) ·{" "}
            {activeDetail ? `${activeDetail.readings.length} valid readings` : "No readings"}
            {activeDetail && ` · ${activeDetail.metrics.durations.gapMinutes.toFixed(1)} min gaps`}
            {lastUpdated ? ` · Synced ${new Date(lastUpdated).toLocaleTimeString()}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            value={mode}
            onValueChange={(val) => {
              setMode(val as DataSource);
              setActiveBatchId(null);
              setCompleteWarning(null);
            }}
          >
            <TabsList>
              <TabsTrigger value="live">LIVE</TabsTrigger>
              <TabsTrigger value="sim">SIMULATION</TabsTrigger>
            </TabsList>
          </Tabs>

          {mode === "live" && apiOnline && (
            <UsbSerialButton
              activeBatchId={activeDetail?.batch.id ?? activeBatchId}
              onEnsureLiveBatch={handleCreateLiveBatch}
              onReadingSent={() => void loadLiveOrApiData()}
            />
          )}

          {mode === "sim" && (
            <Button variant="outline" size="sm" onClick={handleRunSimulation}>
              <Play className="mr-1.5 h-3.5 w-3.5" />
              {apiOnline ? "Generate 24h Sim" : "Reset Local Sim"}
            </Button>
          )}

          {activeDetail && apiOnline && (
            <>
              <Link
                href={`/batches/${encodeURIComponent(activeDetail.batch.id)}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <FileText className="mr-1.5 h-3.5 w-3.5" />
                Workspace
              </Link>
              <Link
                href={`/card/${encodeURIComponent(activeDetail.batch.id)}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Printer className="mr-1.5 h-3.5 w-3.5" />
                Passport
              </Link>
              {batchStatus !== "completed" && (
                <Button variant="secondary" size="sm" onClick={handleCompleteBatch}>
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  Complete Batch
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {completeWarning && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle className="text-sm font-semibold">Missing Evidence Warning</AlertTitle>
          <AlertDescription className="text-xs">{completeWarning}</AlertDescription>
        </Alert>
      )}

      {/* Batch Selector */}
      {filteredBatches.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-600">Select Batch:</span>
          {filteredBatches.map((b) => (
            <Button
              key={b.id}
              size="sm"
              variant={activeDetail?.batch.id === b.id ? "default" : "outline"}
              onClick={() => setActiveBatchId(b.id)}
            >
              {b.id}
            </Button>
          ))}
        </div>
      )}

      {/* Offline / Error State */}
      {!apiOnline && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle className="font-semibold">
            API Offline ({errorMsg ?? "Backend unavailable"})
          </AlertTitle>
          <AlertDescription className="text-xs">
            {mode === "live"
              ? "Cannot display LIVE sensor readings while the API is offline. Switch to SIMULATION to preview the 24-hour demonstration batch."
              : "Showing local deterministic 24-hour SIMULATION preview. Simulated values are never mixed into LIVE batches."}
          </AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading && !activeDetail && (
        <div className="flex h-48 items-center justify-center rounded-xl border bg-white text-sm text-slate-500">
          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
          Loading kiln telemetry…
        </div>
      )}

      {/* Empty LIVE Batch State */}
      {!loading && mode === "live" && apiOnline && !activeDetail && (
        <Alert className="bg-white">
          <AlertTitle>No LIVE batch active yet</AlertTitle>
          <AlertDescription className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              Create a LIVE batch (or wait for the ESP32-S3 to POST readings) to start monitoring.
            </span>
            <Button size="sm" onClick={handleCreateLiveBatch}>
              Start LIVE Batch
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Main Content */}
      {activeDetail && (
        <div className="space-y-6">
          <SensorCards
            source={activeDetail.batch.source}
            latestReading={latestReading}
            metrics={activeDetail.metrics}
          />

          <CopilotPanel
            recommendations={recommendations}
            onRunCopilot={handleRunCopilot}
            onAcknowledge={handleAcknowledge}
            mocked={copilotMocked}
          />

          <TemperatureChart readings={activeDetail.readings} />

          <div className="grid gap-4 lg:grid-cols-2">
            <BandDurationsCard
              durations={activeDetail.metrics.durations}
              gaps={activeDetail.metrics.gaps}
            />
            <AlertLogCard alerts={activeDetail.metrics.alerts} />
          </div>

          <BatchInputsCard
            batchId={activeDetail.batch.id}
            weights={activeDetail.weights}
            onAddWeight={handleAddWeight}
            onSetAnchor={handleSetAnchor}
          />

          <ActivityTimeline events={events} onAddNote={handleAddNote} />
        </div>
      )}
    </div>
  );
}
