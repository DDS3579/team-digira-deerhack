"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Printer, FileText, Play } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { BlurFade } from "@/components/ui/blur-fade";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertLogCard } from "@/components/dashboard/AlertLogCard";
import { BandDurationsCard } from "@/components/dashboard/BandDurationsCard";
import { BatchInputsCard } from "@/components/dashboard/BatchInputsCard";
import { SensorCards } from "@/components/dashboard/SensorCards";
import { SourceBadge } from "@/components/dashboard/SourceBadge";
import { TemperatureChart } from "@/components/dashboard/TemperatureChart";
import { UsbSerialButton } from "@/components/dashboard/UsbSerialButton";
import {
  createBatch,
  fetchBatchDetail,
  fetchBatches,
  submitAnchor,
  submitWeight,
  triggerSimulation,
} from "@/lib/client/api";
import type {
  AnchorEntryInput,
  BatchDetail,
  BatchSummary,
  DataSource,
  WeightEntryInput,
} from "@/lib/contracts";
import { computeBatchMetrics } from "@/lib/physics";
import { generateSimulatedBatch } from "@/lib/simulator";

const POLL_INTERVAL_MS = 2000;

export default function DashboardPage() {
  const [mode, setMode] = useState<DataSource>("live");
  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const [detail, setDetail] = useState<BatchDetail | null>(null);
  const [localSimDetail, setLocalSimDetail] = useState<BatchDetail>(() =>
    generateSimulatedBatch(),
  );
  const [apiOnline, setApiOnline] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const loadLiveOrApiData = useCallback(async () => {
    try {
      const list = await fetchBatches();
      setApiOnline(true);
      setErrorMsg(null);
      setBatches(list);

      const matching = list.filter((b) => b.source === mode);
      const targetId =
        activeBatchId && matching.some((b) => b.id === activeBatchId)
          ? activeBatchId
          : matching[0]?.id ?? null;

      if (targetId !== activeBatchId) {
        setActiveBatchId(targetId);
      }

      if (targetId) {
        const batchDetail = await fetchBatchDetail(targetId);
        setDetail(batchDetail);
      } else {
        setDetail(null);
      }
      setLastUpdated(Date.now());
    } catch (err) {
      setApiOnline(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to reach the Alaichi API.",
      );
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [activeBatchId, mode]);

  useEffect(() => {
    const initial = setTimeout(() => {
      void loadLiveOrApiData();
    }, 0);

    const timer = setInterval(() => {
      void loadLiveOrApiData();
    }, POLL_INTERVAL_MS);

    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [loadLiveOrApiData]);

  async function handleCreateLiveBatch(): Promise<string> {
    const id = `B-LIVE-${new Date().toISOString().slice(11, 19).replaceAll(":", "")}`;
    await createBatch({ id, source: "live" });
    setActiveBatchId(id);
    await loadLiveOrApiData();
    return id;
  }

  async function handleRunSimulation() {
    if (apiOnline) {
      const sim = await triggerSimulation();
      setActiveBatchId(sim.batch.id);
      setDetail(sim);
      await loadLiveOrApiData();
    } else {
      setLocalSimDetail(generateSimulatedBatch());
    }
  }

  async function handleAddWeight(input: WeightEntryInput) {
    if (mode === "sim" && !apiOnline) {
      const nextWeights = [...localSimDetail.weights, { ...input, ts: Date.now() }];
      setLocalSimDetail({
        ...localSimDetail,
        weights: nextWeights,
        metrics: computeBatchMetrics(
          localSimDetail.readings,
          nextWeights,
          localSimDetail.anchor,
        ),
      });
      return;
    }

    await submitWeight(input);
    await loadLiveOrApiData();
  }

  async function handleSetAnchor(input: AnchorEntryInput) {
    if (mode === "sim" && !apiOnline) {
      const nextAnchor = { ...input, ts: Date.now() };
      setLocalSimDetail({
        ...localSimDetail,
        anchor: nextAnchor,
        metrics: computeBatchMetrics(
          localSimDetail.readings,
          localSimDetail.weights,
          nextAnchor,
        ),
      });
      return;
    }

    await submitAnchor(input);
    await loadLiveOrApiData();
  }

  // Never show simulation data as LIVE. Only use localSimDetail when mode === "sim" and API is offline or has no sim batch yet.
  const activeDetail =
    mode === "sim" ? detail ?? localSimDetail : detail;

  const latestReading =
    activeDetail && activeDetail.readings.length > 0
      ? activeDetail.readings[activeDetail.readings.length - 1]
      : null;

  const filteredBatches = batches.filter((b) => b.source === mode);

  return (
    <div className="space-y-6">
      {/* Top Bar: Mode Switcher, Source Badge, Batch Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Kiln Dashboard
            </h1>
            <SourceBadge source={mode} />
            {activeDetail && (
              <Badge variant="outline" className="font-mono text-xs">
                {activeDetail.batch.id}
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Polling every 2 seconds
            {lastUpdated
              ? ` · Last sync ${new Date(lastUpdated).toLocaleTimeString()}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            value={mode}
            onValueChange={(val) => {
              setMode(val as DataSource);
              setActiveBatchId(null);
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
                Batch Detail
              </Link>
              <Link
                href={`/card/${encodeURIComponent(activeDetail.batch.id)}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Printer className="mr-1.5 h-3.5 w-3.5" />
                Print Card
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Batch selector if multiple batches exist for this mode */}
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
              ? "Cannot display LIVE sensor readings while the API is offline. Switch to SIMULATION to preview the 24-hour demonstration batch, or start the backend API."
              : "Showing local deterministic 24-hour SIMULATION preview. Simulated values are invented for demonstration and are never mixed into LIVE batches."}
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
              Create LIVE Batch
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Main Dashboard Content */}
      {activeDetail && (
        <BlurFade delay={0.05} inView>
          <div className="space-y-6">
            <SensorCards
              source={activeDetail.batch.source}
              latestReading={latestReading}
              metrics={activeDetail.metrics}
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
          </div>
        </BlurFade>
      )}
    </div>
  );
}
