"use client";

import { useCallback, useEffect, useState } from "react";
import { Cpu, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DeviceStateBadge } from "@/components/dashboard/SourceBadge";
import { fetchDeviceHealth } from "@/lib/client/api";
import type { DeviceHealth } from "@/lib/contracts/index";

export default function DevicesPage() {
  const [deviceId, setDeviceId] = useState("alaichi-01");
  const [sensorLocation, setSensorLocation] = useState("Product bed — tray center (bench)");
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
      setErrorMsg(err instanceof Error ? err.message : "Failed to fetch device health.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(deviceId), 0);
    return () => clearTimeout(timer);
  }, [deviceId, load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Device Health</h1>
          <p className="text-xs text-slate-500">
            ESP32-S3 telemetry freshness, sensor availability, and sequence integrity.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => load(deviceId)} disabled={loading}>
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Alert className="border-slate-300 bg-white">
        <AlertTitle className="text-xs font-semibold">Telemetry Freshness Notice</AlertTitle>
        <AlertDescription className="text-xs text-slate-600">
          Device online status is inferred from the last accepted telemetry packet—not a direct electrical health test. Stale or missing telemetry is never treated as normal.
        </AlertDescription>
      </Alert>

      {mocked && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTitle className="text-xs font-semibold">MOCK ADAPTER ACTIVE</AlertTitle>
          <AlertDescription className="text-xs">
            <code>GET /api/devices/[id]/health</code> is not yet live on the backend; showing fallback device state.
          </AlertDescription>
        </Alert>
      )}

      {errorMsg && (
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTitle className="text-xs font-semibold">Error</AlertTitle>
          <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
        </Alert>
      )}

      <Card className="bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Inspect Device</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="dev-id" className="text-xs">Device ID</Label>
            <Input
              id="dev-id"
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              className="mt-1 h-8 text-xs font-mono"
            />
          </div>
          <div>
            <Label htmlFor="dev-loc" className="text-xs">Configured Sensor Location</Label>
            <Input
              id="dev-loc"
              value={sensorLocation}
              onChange={(e) => setSensorLocation(e.target.value)}
              className="mt-1 h-8 text-xs"
            />
          </div>
        </CardContent>
      </Card>

      {health && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Connection State</CardTitle>
              <Cpu className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent className="space-y-2">
              <DeviceStateBadge status={health.status} ageSeconds={health.ageSeconds} />
              <p className="text-xs text-slate-600">
                Stale threshold: {health.staleAfterSeconds}s
              </p>
              <p className="text-xs text-slate-500">
                Last seen: {health.lastSeenAt ? new Date(health.lastSeenAt).toLocaleString() : "Never seen"}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Sensor Availability</CardTitle>
              <CardDescription className="text-[11px]">{sensorLocation}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span>DHT11 (Primary Temp)</span>
                <Badge variant="outline">
                  {health.latestReading ? `${health.latestReading.T.toFixed(1)} °C` : "Unavailable"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>DHT11 (Air RH)</span>
                <Badge variant="outline">
                  {health.latestReading?.RH !== null && health.latestReading?.RH !== undefined
                    ? `${health.latestReading.RH.toFixed(1)}%`
                    : "Unavailable"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>DS18B20 (Secondary Temp)</span>
                <Badge variant="outline">
                  {health.latestReading?.dhtT !== null && health.latestReading?.dhtT !== undefined
                    ? `${health.latestReading.dhtT.toFixed(1)} °C`
                    : "Unavailable"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Packet Integrity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs text-slate-700">
              <p>Total accepted readings: <strong>{health.totalReadings}</strong></p>
              <p>Invalid readings rejected: <strong>{health.invalidReadingCount}</strong></p>
              <p>Sequence gaps detected: <strong>{health.sequenceGapCount}</strong></p>
              <p>Duplicate packets: <strong>{health.duplicatePacketCount}</strong></p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
