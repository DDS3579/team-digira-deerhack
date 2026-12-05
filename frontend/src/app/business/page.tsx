"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Briefcase,
  Package,
  Plus,
  RefreshCw,
  Scale,
  TrendingUp,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { fetchBusinessOverview, type OverviewResponse } from "@/lib/business/client";

export default function BusinessOverviewPage() {
  const router = useRouter();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchBusinessOverview();
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load business overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  if (loading && !data) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-slate-500">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Loading business overview...
      </div>
    );
  }

  const currency = data?.overview.baseCurrency ?? "NPR";
  const overview = data?.overview;
  const recentRecords = data?.recentRecords ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {data?.settings.businessName ?? "Business Overview"}
            </h1>
            <Badge variant="outline" className="border-slate-300 bg-white font-mono text-xs">
              Base Currency: {currency}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Recorded batch economics and estimated gross contribution (excludes unrecorded overhead and taxes).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          <AlertTitle className="text-xs font-semibold">Storage / API Error</AlertTitle>
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      {showCreate && (
        <CreateCommercialRecordForm
          baseCurrency={currency}
          onCancel={() => setShowCreate(false)}
          onCreated={(batchId) => {
            setShowCreate(false);
            router.push(`/business/batches/${encodeURIComponent(batchId)}`);
          }}
        />
      )}

      {overview && overview.demoBatchesExcluded > 0 && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle className="text-xs font-semibold">
            {overview.demoBatchesExcluded} DEMO record(s) excluded from LIVE totals
          </AlertTitle>
          <AlertDescription className="text-xs">
            Simulation/demo records appear in the register with a SIMULATION / DEMO badge and never inflate live financial KPIs.
          </AlertDescription>
        </Alert>
      )}

      {overview && overview.skippedCurrencyRecords > 0 && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle className="text-xs font-semibold">Currency Conversion Notice</AlertTitle>
          <AlertDescription className="text-xs">
            {overview.skippedCurrencyRecords} batch record(s) in another currency lack a manual conversion rate to {currency} and were omitted from totals.
          </AlertDescription>
        </Alert>
      )}

      {overview && overview.totalBatches === 0 && recentRecords.length === 0 ? (
        <Card className="border-dashed bg-white">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Briefcase className="h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No business records yet
            </h2>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              Start by linking a commercial record to an existing Alaichi kiln batch ID. We never fabricate prices, revenue, or production numbers.
            </p>
            <Button className="mt-4" size="sm" onClick={() => setShowCreate(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Create first batch record
            </Button>
          </CardContent>
        </Card>
      ) : (
        overview && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium text-slate-600">
                    Commercial Batches
                  </CardTitle>
                  <Package className="h-4 w-4 text-slate-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{overview.totalBatches}</div>
                  <p className="mt-1 text-xs text-slate-500">
                    {overview.activeBatches} active · {overview.completedBatches} completed
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium text-slate-600">
                    Processed Volume
                  </CardTitle>
                  <Scale className="h-4 w-4 text-slate-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {overview.totalRawInputKg.toLocaleString()} kg
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Dried output recorded: {overview.totalDriedOutputKg.toLocaleString()} kg
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium text-slate-600">
                    Invoiced Revenue &amp; Direct Cost
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-slate-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-xl font-bold">
                    {formatCurrency(overview.totalInvoicedRevenue, currency)}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Direct costs: {formatCurrency(overview.totalDirectCost, currency)}
                  </p>
                  <p
                    className={`mt-1 text-xs font-semibold ${
                      overview.totalGrossContribution < 0 ? "text-red-600" : "text-emerald-700"
                    }`}
                  >
                    Est. contribution: {formatCurrency(overview.totalGrossContribution, currency)}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium text-slate-600">
                    Cash &amp; Receivables
                  </CardTitle>
                  <Banknote className="h-4 w-4 text-slate-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-xl font-bold text-emerald-700">
                    {formatCurrency(overview.totalCashCollected, currency)}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Outstanding receivable: {formatCurrency(overview.totalReceivable, currency)}
                  </p>
                  {overview.totalSupplierUnpaid > 0 && (
                    <p className="mt-0.5 text-xs text-amber-700">
                      Unpaid procurement: {formatCurrency(overview.totalSupplierUnpaid, currency)}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {overview.costByCategory.length > 0 && (
              <Card className="bg-white">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">
                    Recorded Cost Breakdown ({currency})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Aggregated from non-demo commercial batches.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {overview.costByCategory.map((item) => (
                      <div
                        key={item.category}
                        className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-slate-600">
                          {item.category.replace(/_/g, " ")}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(item.amount, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="bg-white">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-sm font-semibold">Recent Commercial Batches</CardTitle>
                  <CardDescription className="text-xs">
                    Click any batch to edit costs, issue invoices, or record payments.
                  </CardDescription>
                </div>
                <Link
                  href="/business/batches"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  View All
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Batch</TableHead>
                      <TableHead className="text-xs">Model</TableHead>
                      <TableHead className="text-xs">Source</TableHead>
                      <TableHead className="text-xs text-right">Raw / Dried (kg)</TableHead>
                      <TableHead className="text-xs text-right">Direct Cost</TableHead>
                      <TableHead className="text-xs text-right">Invoiced</TableHead>
                      <TableHead className="text-xs text-right">Collected</TableHead>
                      <TableHead className="text-xs text-right">Est. Contribution</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentRecords.map(({ record, economics }) => (
                      <TableRow key={record.id}>
                        <TableCell className="text-xs">
                          <Link
                            href={`/business/batches/${encodeURIComponent(record.batchId)}`}
                            className="font-mono font-semibold text-emerald-700 hover:underline"
                          >
                            {record.batchId}
                          </Link>
                          {record.batchLabel !== record.batchId && (
                            <div className="text-[11px] text-slate-500">{record.batchLabel}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          <CommercialModelBadge model={record.model} />
                        </TableCell>
                        <TableCell className="text-xs">
                          <RecordSourceBadge source={record.source} />
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono">
                          {record.rawInputKg} /{" "}
                          {record.driedOutputKg !== null ? record.driedOutputKg : "—"}
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono">
                          {formatCurrency(economics.totalDirectCost, record.currency)}
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono">
                          {formatCurrency(economics.invoicedRevenue, record.currency)}
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono">
                          {formatCurrency(economics.cashCollected, record.currency)}
                        </TableCell>
                        <TableCell
                          className={`text-xs text-right font-mono font-semibold ${
                            economics.grossContribution < 0 ? "text-red-600" : "text-emerald-700"
                          }`}
                        >
                          {formatCurrency(economics.grossContribution, record.currency)}
                        </TableCell>
                        <TableCell className="text-xs">
                          <CommercialStatusBadge status={record.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )
      )}
    </div>
  );
}
