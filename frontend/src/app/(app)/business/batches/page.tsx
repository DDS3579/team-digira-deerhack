"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Plus, RefreshCw, Search } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import {
  CommercialModelBadge,
  CommercialStatusBadge,
  RecordSourceBadge,
} from "@/components/business/BusinessBadges";
import { CreateCommercialRecordForm } from "@/components/business/CreateCommercialRecordForm";
import { formatCurrency } from "@/lib/business/calculations";
import { fetchBusinessRecords, type RecordsListResponse } from "@/lib/business/client";
import type { CommercialModel, CommercialRecordStatus } from "@/types/business";

export default function BusinessBatchesPage() {
  const router = useRouter();
  const [data, setData] = useState<RecordsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [query, setQuery] = useState("");
  const [modelFilter, setModelFilter] = useState<"ALL" | CommercialModel>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CommercialRecordStatus>("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchBusinessRecords();
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load batch register.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const filtered = useMemo(() => {
    const items = data?.records ?? [];
    const q = query.trim().toLowerCase();
    return items.filter(({ record }) => {
      if (modelFilter !== "ALL" && record.model !== modelFilter) return false;
      if (statusFilter !== "ALL" && record.status !== statusFilter) return false;
      if (!q) return true;
      return (
        record.batchId.toLowerCase().includes(q) ||
        record.batchLabel.toLowerCase().includes(q) ||
        (record.supplierName ?? "").toLowerCase().includes(q) ||
        (record.customerName ?? "").toLowerCase().includes(q)
      );
    });
  }, [data, query, modelFilter, statusFilter]);

  const baseCurrency = data?.settings.baseCurrency ?? "NPR";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Batch Economics Register
          </h1>
          <p className="text-xs text-slate-500">
            Commercial records linked to Alaichi kiln batches ({baseCurrency} default).
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowCreate((v) => !v)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            New Batch Record
          </Button>
        </div>
      </div>

      {error && (
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      {showCreate && (
        <CreateCommercialRecordForm
          baseCurrency={baseCurrency}
          onCancel={() => setShowCreate(false)}
          onCreated={(batchId) => {
            setShowCreate(false);
            router.push(`/business/batches/${encodeURIComponent(batchId)}`);
          }}
        />
      )}

      <Card className="bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Filter &amp; Search</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search batch ID, label, supplier, buyer..."
              className="h-9 pl-8 text-xs"
            />
          </div>
          <select
            aria-label="Filter by commercial model"
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value as "ALL" | CommercialModel)}
            className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="ALL">All Commercial Models</option>
            <option value="OWN_AND_SELL">OWN_AND_SELL</option>
            <option value="DRYING_SERVICE">DRYING_SERVICE</option>
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | CommercialRecordStatus)}
            className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">DRAFT</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </CardContent>
      </Card>

      <Card className="bg-white">
        <CardContent className="overflow-x-auto pt-6">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No matching commercial batch records found.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Batch ID</TableHead>
                  <TableHead className="text-xs">Model</TableHead>
                  <TableHead className="text-xs">Party</TableHead>
                  <TableHead className="text-xs text-right">Raw (kg)</TableHead>
                  <TableHead className="text-xs text-right">Dried (kg)</TableHead>
                  <TableHead className="text-xs text-right">Cost</TableHead>
                  <TableHead className="text-xs text-right">Invoiced</TableHead>
                  <TableHead className="text-xs text-right">Collected</TableHead>
                  <TableHead className="text-xs text-right">Outstanding</TableHead>
                  <TableHead className="text-xs text-right">Contribution</TableHead>
                  <TableHead className="text-xs">Status / Source</TableHead>
                  <TableHead className="text-xs text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(({ record, economics }) => (
                  <TableRow key={record.id}>
                    <TableCell className="text-xs">
                      <div className="font-mono font-semibold text-slate-900">{record.batchId}</div>
                      {record.batchLabel !== record.batchId && (
                        <div className="text-[11px] text-slate-500">{record.batchLabel}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <CommercialModelBadge model={record.model} />
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {record.model === "OWN_AND_SELL"
                        ? record.customerName || record.supplierName || "—"
                        : record.customerName || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono">
                      {record.rawInputKg}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono">
                      {record.driedOutputKg ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono">
                      {formatCurrency(economics.totalDirectCost, record.currency)}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono">
                      {formatCurrency(economics.invoicedRevenue, record.currency)}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono text-emerald-700">
                      {formatCurrency(economics.cashCollected, record.currency)}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono text-amber-700">
                      {formatCurrency(economics.receivable, record.currency)}
                    </TableCell>
                    <TableCell
                      className={`text-xs text-right font-mono font-semibold ${
                        economics.grossContribution < 0 ? "text-red-600" : "text-emerald-700"
                      }`}
                    >
                      {formatCurrency(economics.grossContribution, record.currency)}
                    </TableCell>
                    <TableCell className="space-y-1 text-xs">
                      <div>
                        <CommercialStatusBadge status={record.status} />
                      </div>
                      <div>
                        <RecordSourceBadge source={record.source} />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/business/batches/${encodeURIComponent(record.batchId)}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        Open
                      </Link>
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
