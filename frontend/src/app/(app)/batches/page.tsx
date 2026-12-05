"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileText, Play, Plus, Printer, RefreshCw, Search } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProfileStatusBadge, SourceBadge } from "@/components/dashboard/SourceBadge";
import { createBatch, fetchBatches, triggerSimulation } from "@/lib/client/api";
import type { BatchSummary as LegacyBatchSummary } from "@/lib/contracts";

export default function BatchesPage() {
  const [batches, setBatches] = useState<LegacyBatchSummary[]>([]);
  const [newBatchId, setNewBatchId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "live" | "sim">("all");
  const [compareA, setCompareA] = useState<string>("");
  const [compareB, setCompareB] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchBatches();
      setBatches(data as unknown as LegacyBatchSummary[]);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to load batches from API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      const matchesSearch = b.id.toLowerCase().includes(searchQuery.trim().toLowerCase());
      const matchesSource = sourceFilter === "all" || b.source === sourceFilter;
      return matchesSearch && matchesSource;
    });
  }, [batches, searchQuery, sourceFilter]);

  const batchA = batches.find((b) => b.id === compareA) ?? null;
  const batchB = batches.find((b) => b.id === compareB) ?? null;

  async function handleCreateLive(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newBatchId.trim() || `B-LIVE-${Date.now().toString().slice(-4)}`;
    setBusy(true);
    try {
      await createBatch({ id: trimmed, source: "live", startImmediately: true });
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
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate simulation batch.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Batch History &amp; Comparison
          </h1>
          <p className="text-xs text-slate-500">
            Search recorded LIVE and SIMULATION batches, review evidence state, and open printable passports.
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
              placeholder="Batch ID (e.g. B-LIVE-01)"
              value={newBatchId}
              onChange={(e) => setNewBatchId(e.target.value)}
              className="sm:max-w-xs font-mono"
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
          <AlertTitle className="text-sm font-semibold">API Notice</AlertTitle>
          <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
        </Alert>
      )}

      {/* Search & Filter */}
      <Card className="bg-white">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base font-semibold text-slate-900">
              Recorded Batches ({filteredBatches.length})
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search batch ID…"
                  className="h-8 pl-8 text-xs w-44"
                />
              </div>
              <div className="flex gap-1">
                {(["all", "live", "sim"] as const).map((src) => (
                  <Button
                    key={src}
                    size="sm"
                    variant={sourceFilter === src ? "default" : "outline"}
                    onClick={() => setSourceFilter(src)}
                    className="h-8 text-xs uppercase"
                  >
                    {src}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-32 items-center justify-center text-sm text-slate-500">
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Loading batches…
            </div>
          ) : filteredBatches.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No batches match your filter. Create a LIVE batch or generate a 24-hour simulation.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch ID</TableHead>
                  <TableHead>Source &amp; Profile</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead>Readings</TableHead>
                  <TableHead>Moisture Evidence</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBatches.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell className="font-mono font-semibold text-slate-900">
                      {batch.id}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SourceBadge source={batch.source} />
                        <ProfileStatusBadge status="demo_only" />
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {batch.startedAt ? new Date(batch.startedAt).toLocaleString() : "Draft"}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">
                      {batch.readingCount ?? 0}
                    </TableCell>
                    <TableCell>
                      {batch.hasAnchor ? (
                        <Badge className="bg-sky-100 text-sky-900 hover:bg-sky-100 text-[10px]">
                          METER ANCHORED
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-amber-800 border-amber-300">
                          ESTIMATED ONLY
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/batches/${encodeURIComponent(batch.id)}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                        >
                          <FileText className="mr-1 h-3.5 w-3.5" />
                          Workspace
                        </Link>
                        <Link
                          href={`/card/${encodeURIComponent(batch.id)}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                        >
                          <Printer className="mr-1 h-3.5 w-3.5" />
                          Passport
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

      {/* Two-Batch Comparison (Measured Metrics Only) */}
      {batches.length >= 2 && (
        <Card className="bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-slate-900">
              Compare Two Batches (Measured Metrics Only)
            </CardTitle>
            <CardDescription className="text-xs">
              Compares recorded readings, weights, and evidence presence without assigning a quality rank or score.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="compare-a" className="text-xs font-medium text-slate-700">
                  Batch A
                </label>
                <select
                  id="compare-a"
                  value={compareA}
                  onChange={(e) => setCompareA(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                >
                  <option value="">Select first batch…</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} ({b.source})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="compare-b" className="text-xs font-medium text-slate-700">
                  Batch B
                </label>
                <select
                  id="compare-b"
                  value={compareB}
                  onChange={(e) => setCompareB(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                >
                  <option value="">Select second batch…</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} ({b.source})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {batchA && batchB && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Metric</TableHead>
                    <TableHead className="font-mono">{batchA.id}</TableHead>
                    <TableHead className="font-mono">{batchB.id}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="text-xs font-medium">Data Source</TableCell>
                    <TableCell><SourceBadge source={batchA.source} /></TableCell>
                    <TableCell><SourceBadge source={batchB.source} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs font-medium">Recorded Readings</TableCell>
                    <TableCell className="text-xs">{batchA.readingCount ?? 0}</TableCell>
                    <TableCell className="text-xs">{batchB.readingCount ?? 0}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs font-medium">Latest Temp (DS18B20)</TableCell>
                    <TableCell className="text-xs">
                      {batchA.latestReading ? `${batchA.latestReading.T.toFixed(1)} °C` : "Unavailable"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {batchB.latestReading ? `${batchB.latestReading.T.toFixed(1)} °C` : "Unavailable"}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-xs font-medium">Moisture Meter Anchor</TableCell>
                    <TableCell className="text-xs">
                      {batchA.hasAnchor ? "MEASURED" : "Not recorded"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {batchB.hasAnchor ? "MEASURED" : "Not recorded"}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
