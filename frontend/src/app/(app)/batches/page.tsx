"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ExternalLink,
  Layers,
  MoreHorizontal,
  Plus,
  Printer,
  RefreshCw,
  Search,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  BatchStatusBadge,
  SourceBadge,
} from "@/components/dashboard/SourceBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { createBatch, fetchBatches } from "@/lib/client/api";
import type { DataSource } from "@/lib/contracts";
import type { BatchSummary } from "@/lib/contracts/index";

type ExtendedSummary = BatchSummary & {
  originDistrict?: string;
};

function formatRelativeDate(ts: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.round(diffMin / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(ts).toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function BatchesPage() {
  const router = useRouter();
  const [batches, setBatches] = useState<ExtendedSummary[]>([]);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | DataSource>("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create batch dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [newBatchId, setNewBatchId] = useState("");
  const [newOrigin, setNewOrigin] = useState("Ilam Cooperative — Kiln 1");
  const [creating, setCreating] = useState(false);

  // Compare state
  const [compareA, setCompareA] = useState<string>("");
  const [compareB, setCompareB] = useState<string>("");

  const load = useCallback(async () => {
    try {
      const list = (await fetchBatches()) as unknown as ExtendedSummary[];
      setBatches(list);
      setErrorMsg(null);
      if (list.length >= 2) {
        setCompareA((prev) => prev || list[0].id);
        setCompareB((prev) => prev || list[1].id);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load batches.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (sourceFilter !== "all" && b.source !== sourceFilter) return false;
      if (q && !b.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [batches, search, sourceFilter]);

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setErrorMsg(null);
    try {
      const id =
        newBatchId.trim() ||
        `B-LIVE-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}`;
      await createBatch({
        id,
        source: "live",
        originDistrict: newOrigin.trim() || undefined,
      });
      setNewBatchId("");
      setCreateOpen(false);
      await load();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to start batch.",
      );
    } finally {
      setCreating(false);
    }
  }

  const batchA = batches.find((b) => b.id === compareA) ?? null;
  const batchB = batches.find((b) => b.id === compareB) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batches"
        description="Search curing runs, inspect evidence completeness, and compare measured process metrics."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw
                className={`size-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="size-3.5" />
              New batch
            </Button>
          </>
        }
      />

      {errorMsg && (
        <Alert variant="warning">
          <AlertTriangle className="size-4" />
          <AlertTitle>Notice</AlertTitle>
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="history" className="space-y-4">
        <TabsList>
          <TabsTrigger value="history">
            History ({batches.length})
          </TabsTrigger>
          <TabsTrigger value="compare" disabled={batches.length < 2}>
            Compare
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <InputGroup className="sm:max-w-sm">
              <InputGroupAddon>
                <Search className="size-4 text-muted-foreground" />
              </InputGroupAddon>
              <InputGroupInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by batch ID..."
              />
            </InputGroup>

            <ToggleGroup
              value={[sourceFilter]}
              onValueChange={(vals) => {
                const next = vals[0] as "all" | DataSource | undefined;
                if (next) setSourceFilter(next);
              }}
              variant="outline"
              size="sm"
            >
              <ToggleGroupItem value="all">All</ToggleGroupItem>
              <ToggleGroupItem value="live">LIVE</ToggleGroupItem>
              <ToggleGroupItem value="sim">SIM</ToggleGroupItem>
            </ToggleGroup>
          </div>

          {loading ? (
            <Card className="rounded-xl border p-5">
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            </Card>
          ) : filtered.length === 0 ? (
            <Empty className="min-h-[260px] border bg-card">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Layers className="size-5" />
                </EmptyMedia>
                <EmptyTitle>No batches found</EmptyTitle>
                <EmptyDescription>
                  Start a new live batch or adjust your search and source filters.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="size-3.5" />
                  New batch
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <>
              {/* Desktop Table */}
              <Card className="hidden rounded-xl border p-0 md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Batch ID</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Started</TableHead>
                      <TableHead className="text-right">Readings</TableHead>
                      <TableHead className="text-right">Latest temp</TableHead>
                      <TableHead className="text-right">Moisture</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((b) => (
                      <TableRow
                        key={b.id}
                        className="cursor-pointer"
                        onClick={() =>
                          router.push(`/batches/${encodeURIComponent(b.id)}`)
                        }
                      >
                        <TableCell className="font-mono text-sm font-medium">
                          {b.id}
                        </TableCell>
                        <TableCell>
                          <SourceBadge source={b.source} />
                        </TableCell>
                        <TableCell>
                          <BatchStatusBadge status={b.status ?? "active"} />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground tabular-nums">
                          {b.startedAt ? formatRelativeDate(b.startedAt) : "Not started"}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {b.readingCount}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {b.latestReading ? `${b.latestReading.T.toFixed(1)} °C` : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={b.hasAnchor ? "ok" : "neutral"}>
                            {b.hasAnchor ? "Anchored" : "Estimated"}
                          </Badge>
                        </TableCell>
                        <TableCell
                          className="text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <Link
                              href={`/batches/${encodeURIComponent(b.id)}`}
                              className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                              })}
                            >
                              Open
                            </Link>
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`More actions for ${b.id}`}
                                  />
                                }
                              >
                                <MoreHorizontal className="size-4" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  render={
                                    <Link
                                      href={`/batches/${encodeURIComponent(b.id)}`}
                                    />
                                  }
                                >
                                  <ExternalLink className="size-4" />
                                  Workspace
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  render={
                                    <Link
                                      href={`/card/${encodeURIComponent(b.id)}`}
                                    />
                                  }
                                >
                                  <Printer className="size-4" />
                                  Passport
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              {/* Mobile Card List */}
              <div className="space-y-3 md:hidden">
                {filtered.map((b) => (
                  <Card key={b.id} className="rounded-xl border p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/batches/${encodeURIComponent(b.id)}`}
                          className="font-mono text-sm font-semibold text-foreground hover:underline"
                        >
                          {b.id}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {b.startedAt
                            ? `Started ${formatRelativeDate(b.startedAt)}`
                            : "Not started"}
                        </p>
                      </div>
                      <SourceBadge source={b.source} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                      <BatchStatusBadge status={b.status ?? "active"} />
                      <Badge variant="outline">{b.readingCount} readings</Badge>
                      <Badge variant="outline">
                        {b.latestReading ? `${b.latestReading.T.toFixed(1)} °C` : "No temp"}
                      </Badge>
                      <Badge variant={b.hasAnchor ? "ok" : "neutral"}>
                        {b.hasAnchor ? "Anchored" : "Estimated"}
                      </Badge>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <Link
                        href={`/batches/${encodeURIComponent(b.id)}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                          className: "flex-1 h-10",
                        })}
                      >
                        Open workspace
                      </Link>
                      <Link
                        href={`/card/${encodeURIComponent(b.id)}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                          className: "h-10",
                        })}
                      >
                        <Printer className="size-4" />
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="compare">
          <Card className="rounded-xl border p-4 sm:p-5">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-base font-semibold">
                Compare measured process metrics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-0">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Batch A</Label>
                  <Select
                    value={compareA}
                    onValueChange={(v) => {
                      if (v) setCompareA(v);
                    }}
                  >
                    <SelectTrigger className="h-10 font-mono text-xs sm:h-9">
                      <SelectValue placeholder="Select Batch A" />
                    </SelectTrigger>
                    <SelectContent>
                      {batches.map((b) => (
                        <SelectItem
                          key={b.id}
                          value={b.id}
                          className="font-mono text-xs"
                        >
                          {b.id} ({b.source.toUpperCase()})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Batch B</Label>
                  <Select
                    value={compareB}
                    onValueChange={(v) => {
                      if (v) setCompareB(v);
                    }}
                  >
                    <SelectTrigger className="h-10 font-mono text-xs sm:h-9">
                      <SelectValue placeholder="Select Batch B" />
                    </SelectTrigger>
                    <SelectContent>
                      {batches.map((b) => (
                        <SelectItem
                          key={b.id}
                          value={b.id}
                          className="font-mono text-xs"
                        >
                          {b.id} ({b.source.toUpperCase()})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                    {[
                      {
                        label: "Source",
                        a: batchA.source.toUpperCase(),
                        b: batchB.source.toUpperCase(),
                      },
                      {
                        label: "Accepted readings",
                        a: String(batchA.readingCount),
                        b: String(batchB.readingCount),
                      },
                      {
                        label: "Latest temperature",
                        a:
                          batchA.latestReading !== null
                            ? `${batchA.latestReading.T.toFixed(1)} °C`
                            : "—",
                        b:
                          batchB.latestReading !== null
                            ? `${batchB.latestReading.T.toFixed(1)} °C`
                            : "—",
                      },
                      {
                        label: "Latest weight",
                        a:
                          batchA.latestWeightGrams !== null
                            ? `${batchA.latestWeightGrams.toFixed(1)} g`
                            : "—",
                        b:
                          batchB.latestWeightGrams !== null
                            ? `${batchB.latestWeightGrams.toFixed(1)} g`
                            : "—",
                      },
                      {
                        label: "Moisture evidence",
                        a: batchA.hasAnchor ? "Meter anchored" : "Estimated / none",
                        b: batchB.hasAnchor ? "Meter anchored" : "Estimated / none",
                      },
                    ].map((row) => {
                      const differs = row.a !== row.b;
                      return (
                        <TableRow
                          key={row.label}
                          className={differs ? "bg-status-warn-soft/50" : undefined}
                        >
                          <TableCell className="text-muted-foreground">
                            {row.label}
                          </TableCell>
                          <TableCell className="font-medium tabular-nums">
                            {row.a}
                          </TableCell>
                          <TableCell className="font-medium tabular-nums">
                            {row.b}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start new live batch</DialogTitle>
            <DialogDescription>
              Create a new batch ID to receive ESP32-S3 telemetry and manual measurements.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateBatch} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="dlg-batch-id">Batch ID (optional)</Label>
              <Input
                id="dlg-batch-id"
                value={newBatchId}
                onChange={(e) => setNewBatchId(e.target.value)}
                placeholder="Auto-generated if blank"
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dlg-origin">Origin / Dryer</Label>
              <Input
                id="dlg-origin"
                value={newOrigin}
                onChange={(e) => setNewOrigin(e.target.value)}
                placeholder="Ilam Cooperative — Kiln 1"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? "Starting..." : "Start live batch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
