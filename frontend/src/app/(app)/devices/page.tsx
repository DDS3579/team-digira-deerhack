"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Cpu, Info, RefreshCw, SlidersHorizontal } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DeviceStateBadge } from "@/components/dashboard/SourceBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { fetchDeviceHealth } from "@/lib/client/api";
import type { DeviceHealth } from "@/lib/contracts/index";

function formatRelativeSeen(ts: number | null): string {
  if (!ts) return "Never seen";
  const sec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  return `${Math.round(min / 60)}h ago`;
}

export default function DevicesPage() {
  const [deviceId, setDeviceId] = useState("alaichi-01");
  const [sensorLocation, setSensorLocation] = useState(
    "Product bed — tray center (bench)",
  );
  const [health, setHealth] = useState<DeviceHealth | null>(null);
  const [mocked, setMocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const res = await fetchDeviceHealth(id);
      setHealth(res.data);
      setMocked(res.mocked);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to fetch device health.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(deviceId), 0);
    return () => clearTimeout(timer);
  }, [deviceId, load]);

  const showMockBanner = mocked && process.env.NODE_ENV !== "production";

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            Device Health
            <Popover>
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    className="inline-flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label="Telemetry freshness notice"
                  >
                    <Info className="size-4" />
                  </button>
                }
              />
              <PopoverContent className="w-80 text-xs text-muted-foreground">
                Device online status is inferred from the last accepted telemetry packet—not a direct electrical health test. Stale or missing telemetry is never treated as normal.
              </PopoverContent>
            </Popover>
          </span>
        }
        description="ESP32-S3 telemetry freshness, sensor availability, and sequence integrity."
        actions={
          <>
            <Popover>
              <PopoverTrigger
                render={
                  <Button variant="outline" size="sm">
                    <SlidersHorizontal className="size-3.5" />
                    Device settings
                  </Button>
                }
              />
              <PopoverContent align="end" className="w-80 space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="dev-id">Device ID</Label>
                  <Input
                    id="dev-id"
                    value={deviceId}
                    onChange={(e) => setDeviceId(e.target.value)}
                    className="font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dev-loc">Configured sensor location</Label>
                  <Input
                    id="dev-loc"
                    value={sensorLocation}
                    onChange={(e) => setSensorLocation(e.target.value)}
                  />
                </div>
              </PopoverContent>
            </Popover>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void load(deviceId)}
              disabled={loading}
            >
              <RefreshCw
                className={`size-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </>
        }
        meta={
          <>
            <Badge variant="outline" className="font-mono">
              {deviceId}
            </Badge>
            <Badge variant="neutral">{sensorLocation}</Badge>
          </>
        }
      />

      {showMockBanner && (
        <Alert variant="warning">
          <AlertTriangle className="size-4" />
          <AlertTitle>Local fallback active</AlertTitle>
          <AlertDescription>
            Showing fallback device health while backend telemetry is unavailable.
          </AlertDescription>
        </Alert>
      )}

      {errorMsg && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      )}

      {loading && !health ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="rounded-xl border p-5">
              <Skeleton className="h-28 w-full" />
            </Card>
          ))}
        </div>
      ) : (
        health && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="rounded-xl border p-4 sm:p-5">
              <CardHeader className="flex flex-row items-center justify-between p-0 pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Connection state
                </CardTitle>
                <Cpu className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="space-y-3 p-0">
                <DeviceStateBadge
                  status={health.status}
                  ageSeconds={health.ageSeconds}
                />
                <div className="space-y-1.5 border-t pt-3 text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Stale threshold</span>
                    <span className="font-medium">{health.staleAfterSeconds}s</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Last seen</span>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <span className="cursor-help font-medium">
                            {formatRelativeSeen(health.lastSeenAt)}
                          </span>
                        }
                      />
                      <TooltipContent>
                        {health.lastSeenAt
                          ? new Date(health.lastSeenAt).toLocaleString()
                          : "No packets received"}
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border p-4 sm:p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Sensor availability
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 p-0 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Primary probe</span>
                  <span className="inline-flex items-center gap-2 font-medium tabular-nums">
                    <span
                      className={`size-2 rounded-full ${
                        health.latestReading && Number.isFinite(health.latestReading.T)
                          ? "bg-status-ok"
                          : "bg-status-neutral"
                      }`}
                    />
                    {health.latestReading && Number.isFinite(health.latestReading.T)
                      ? `${health.latestReading.T.toFixed(1)} °C`
                      : "Unavailable"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">DHT22 air RH</span>
                  <span className="inline-flex items-center gap-2 font-medium tabular-nums">
                    <span
                      className={`size-2 rounded-full ${
                        health.latestReading?.RH !== null &&
                        health.latestReading?.RH !== undefined
                          ? "bg-status-ok"
                          : "bg-status-neutral"
                      }`}
                    />
                    {health.latestReading?.RH !== null &&
                    health.latestReading?.RH !== undefined
                      ? `${health.latestReading.RH.toFixed(1)}%`
                      : "Unavailable"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">DHT22 secondary temp</span>
                  <span className="inline-flex items-center gap-2 font-medium tabular-nums">
                    <span
                      className={`size-2 rounded-full ${
                        health.latestReading?.dhtT !== null &&
                        health.latestReading?.dhtT !== undefined
                          ? "bg-status-ok"
                          : "bg-status-neutral"
                      }`}
                    />
                    {health.latestReading?.dhtT !== null &&
                    health.latestReading?.dhtT !== undefined
                      ? `${health.latestReading.dhtT.toFixed(1)} °C`
                      : "Unavailable"}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border p-4 sm:p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Packet integrity
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2.5 p-0">
                {[
                  { label: "Accepted", value: health.totalReadings },
                  { label: "Invalid", value: health.invalidReadingCount },
                  { label: "Seq gaps", value: health.sequenceGapCount },
                  { label: "Duplicates", value: health.duplicatePacketCount },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg border bg-muted/30 p-2.5"
                  >
                    <div className="text-xs text-muted-foreground">
                      {stat.label}
                    </div>
                    <div className="mt-0.5 text-lg font-semibold tabular-nums">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )
      )}
    </div>
  );
}
