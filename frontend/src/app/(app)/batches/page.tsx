"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Play, Printer, FileText, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SourceBadge } from "@/components/dashboard/SourceBadge";
import { createBatch, fetchBatches, triggerSimulation } from "@/lib/client/api";
import type { BatchSummary } from "@/lib/contracts";

export default function BatchesPage() {
  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [newBatchId, setNewBatchId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchBatches();
      setBatches(data);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to load batches from API.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const data = await fetchBatches();
        if (active) {
          setBatches(data);
          setErrorMsg(null);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Unable to load batches from API.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateLive(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newBatchId.trim() || `B-LIVE-${Date.now().toString().slice(-4)}`;
    setBusy(true);
    try {
      await createBatch({ id: trimmed, source: "live" });
      setNewBatchId("");
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create batch.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateSim() {
    setBusy(true);
    try {
      await triggerSimulation();
      await load();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to generate simulation batch.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Drying Batches
          </h1>
          <p className="text-xs text-slate-500">
            View recorded LIVE and SIMULATION batches, inspect metrics, or print batch cards.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleGenerateSim} disabled={busy}>
          <Play className="mr-1.5 h-3.5 w-3.5" />
          Generate 24h Simulation
        </Button>
      </div>

      {/* Create LIVE Batch */}
      <Card className="bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-slate-900">
            Start New LIVE Batch
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateLive} className="flex flex-col gap-2 sm:flex-row">
            <Input
              placeholder="Batch ID (e.g. B-LIVE)"
              value={newBatchId}
              onChange={(e) => setNewBatchId(e.target.value)}
              className="sm:max-w-xs"
            />
            <Button type="submit" disabled={busy}>
              <Plus className="mr-1.5 h-4 w-4" />
              Create LIVE Batch
            </Button>
          </form>
        </CardContent>
      </Card>

      {errorMsg && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle>API Unavailable</AlertTitle>
          <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
        </Alert>
      )}

      <Card className="bg-white">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-40 items-center justify-center text-sm text-slate-500">
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Loading batches…
            </div>
          ) : batches.length === 0 ? (
            <div className="flex h-40 items-center justify-center text-sm text-slate-500">
              No batches recorded yet. Create a LIVE batch or generate a 24-hour simulation.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch ID</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead>Readings</TableHead>
                  <TableHead>Latest Temp</TableHead>
                  <TableHead>Weight Remaining</TableHead>
                  <TableHead>Anchor</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-mono font-medium">{b.id}</TableCell>
                    <TableCell>
                      <SourceBadge source={b.source} />
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {new Date(b.startedAt).toLocaleString()}
                    </TableCell>
                    <TableCell>{b.readingCount}</TableCell>
                    <TableCell>
                      {typeof b.latestReading?.T === "number"
                        ? `${b.latestReading.T.toFixed(1)}°C`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {typeof b.weightRemainingPercent === "number"
                        ? `${b.weightRemainingPercent.toFixed(1)}%`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {b.hasAnchor ? (
                        <Badge className="bg-sky-100 text-sky-900 hover:bg-sky-100 text-[10px]">
                          Anchored
                        </Badge>
                      ) : (
                        <span className="text-xs text-slate-400">None</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/batches/${encodeURIComponent(b.id)}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                        >
                          <FileText className="mr-1 h-3.5 w-3.5" />
                          Details
                        </Link>
                        <Link
                          href={`/card/${encodeURIComponent(b.id)}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                        >
                          <Printer className="mr-1 h-3.5 w-3.5" />
                          Card
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
